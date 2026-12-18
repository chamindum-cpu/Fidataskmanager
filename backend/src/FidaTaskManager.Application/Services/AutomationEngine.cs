using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

/// <summary>
/// Evaluates no-code pm.AutomationRules, logs chronological pm.TaskActivityFeed events,
/// notifies pm.TaskWatchers via SignalR, and auto-spawns next occurrences for Recurring Subtasks.
/// </summary>
public sealed class AutomationEngine : IAutomationEngine
{
    private readonly IWorkspacePowerRepository _power;
    private readonly ISubTaskExtrasRepository _extras;
    private readonly ISubTaskRepository _subTasks;
    private readonly IProjectRepository _projects;
    private readonly INotificationRepository _notifications;
    private readonly IRealtimeNotifier _realtime;
    private readonly ITenantContext _tenant;

    public AutomationEngine(
        IWorkspacePowerRepository power,
        ISubTaskExtrasRepository extras,
        ISubTaskRepository subTasks,
        IProjectRepository projects,
        INotificationRepository notifications,
        IRealtimeNotifier realtime,
        ITenantContext tenant)
    {
        _power = power;
        _extras = extras;
        _subTasks = subTasks;
        _projects = projects;
        _notifications = notifications;
        _realtime = realtime;
        _tenant = tenant;
    }

    public async Task OnSubTaskCreatedAsync(SubTask subTask, int actorUserId, CancellationToken ct = default)
    {
        await _extras.WriteActivityAsync(
            subTask.TaskId,
            subTask.SubTaskId,
            actorUserId,
            "SUBTASK_CREATED",
            $"Created subtask \"{subTask.SubTaskName}\"",
            ct);

        var rules = await _power.GetAutomationRulesAsync(ct);
        var project = await _projects.GetByIdAsync(subTask.TaskId, ct);

        foreach (var rule in rules.Where(r => r.IsActive && r.TriggerType == "SUBTASK_CREATED"))
        {
            if (rule.ActionType == "SET_HIGH_PRIORITY" && subTask.PriorityId != 1)
            {
                subTask.PriorityId = 1;
                await _subTasks.UpdateAsync(subTask, ct);
                await _power.RecordAutomationTriggerAsync(rule.RuleId, ct);
            }
            else if (rule.ActionType == "NOTIFY_PROJECT_MASTER" && project is not null && project.TaskMasterId > 0 && project.TaskMasterId != actorUserId)
            {
                await SendRealtimeNoteAsync(
                    project.TaskMasterId,
                    "AUTOMATION_ALERT",
                    "Automation: New Subtask Created",
                    $"\"{subTask.SubTaskName}\" was added to \"{project.TaskName}\".",
                    $"/projects/{subTask.TaskId}/subtasks",
                    ct);
                await _power.RecordAutomationTriggerAsync(rule.RuleId, ct);
            }
        }
    }

    public async Task OnSubTaskProgressChangedAsync(SubTask subTask, bool newlyCompleted, int actorUserId, CancellationToken ct = default)
    {
        var actionType = newlyCompleted ? "SUBTASK_COMPLETED" : "PROGRESS_UPDATED";
        var summary = newlyCompleted
            ? $"Marked \"{subTask.SubTaskName}\" 100% Complete"
            : $"Updated progress of \"{subTask.SubTaskName}\" to {subTask.CompletionPercentage}%";

        await _extras.WriteActivityAsync(subTask.TaskId, subTask.SubTaskId, actorUserId, actionType, summary, ct);

        // Notify Watchers
        var watchers = await _extras.GetWatchersAsync(subTask.SubTaskId, ct);
        foreach (var watcher in watchers.Where(w => w.UserId != actorUserId))
        {
            await SendRealtimeNoteAsync(
                watcher.UserId,
                "WATCHER_UPDATE",
                newlyCompleted ? "Watched Subtask Completed" : "Watched Subtask Updated",
                summary,
                $"/projects/{subTask.TaskId}/subtasks",
                ct);
        }

        if (!newlyCompleted) return;

        // 1. Recurring Subtask Auto-Spawn
        var meta = await _extras.GetMetaBySubTaskAsync(subTask.SubTaskId, ct);
        if (!string.Equals(meta.RecurrencePattern, "NONE", StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(meta.RecurrencePattern))
        {
            var nextStart = AdvanceDate(subTask.StartDate, meta.RecurrencePattern);
            var nextEnd = AdvanceDate(subTask.EndDate, meta.RecurrencePattern);
            var nextSubTask = new SubTask
            {
                TaskId = subTask.TaskId,
                ParentSubTaskId = subTask.ParentSubTaskId,
                SubTaskName = subTask.SubTaskName,
                PriorityId = subTask.PriorityId,
                StatusId = 1,
                WeightageValue = subTask.WeightageValue,
                CompletionPercentage = 0,
                IsComplete = false,
                IsBudgeted = subTask.IsBudgeted,
                BudgetValue = subTask.BudgetValue,
                UnitId = subTask.UnitId,
                StartDate = nextStart,
                EndDate = nextEnd,
                Description = subTask.Description,
                RichDescription = subTask.RichDescription
            };

            var nextId = await _subTasks.CreateAsync(nextSubTask, ct);
            var assignees = await _subTasks.GetAssigneesAsync(subTask.SubTaskId, ct);
            if (assignees.Count > 0)
            {
                await _subTasks.ReplaceAssigneesAsync(nextId, assignees.Select(a => a.UserId).ToArray(), ct);
            }

            await _extras.UpsertMetaAsync(new SubTaskExtendedMeta
            {
                SubTaskId = nextId,
                EstimatedHours = meta.EstimatedHours,
                SprintPoints = meta.SprintPoints,
                SprintName = meta.SprintName,
                RecurrencePattern = meta.RecurrencePattern,
                CustomStatusId = null
            }, ct);

            await _extras.WriteActivityAsync(
                subTask.TaskId,
                nextId,
                actorUserId,
                "RECURRING_SPAWNED",
                $"Auto-created next {meta.RecurrencePattern.ToLowerInvariant()} occurrence ({nextEnd:yyyy-MM-dd})",
                ct);
        }

        // 2. Evaluate Workflow Automation Rules
        var rules = await _power.GetAutomationRulesAsync(ct);
        var project = await _projects.GetByIdAsync(subTask.TaskId, ct);

        foreach (var rule in rules.Where(r => r.IsActive && r.TriggerType == "SUBTASK_COMPLETED"))
        {
            if (rule.ActionType == "NOTIFY_PROJECT_MASTER" && project is not null && project.TaskMasterId > 0)
            {
                await SendRealtimeNoteAsync(
                    project.TaskMasterId,
                    "AUTOMATION_ALERT",
                    "Subtask Completed",
                    $"\"{subTask.SubTaskName}\" reached 100% in \"{project.TaskName}\".",
                    $"/projects/{subTask.TaskId}/subtasks",
                    ct);
                await _power.RecordAutomationTriggerAsync(rule.RuleId, ct);
            }
        }

        // 3. Check if ALL subtasks in the project are now 100% complete
        var siblingSubtasks = await _subTasks.GetByTaskIdAsync(subTask.TaskId, ct);
        if (siblingSubtasks.Count > 0 && siblingSubtasks.All(s => s.IsComplete || s.CompletionPercentage >= 100))
        {
            foreach (var rule in rules.Where(r => r.IsActive && r.TriggerType == "ALL_SUBTASKS_DONE"))
            {
                if (rule.ActionType == "COMPLETE_PROJECT" && project is not null && project.StatusId != 3)
                {
                    project.StatusId = 3;
                    await _projects.UpdateAsync(project, ct);
                    await _extras.WriteActivityAsync(
                        project.TaskId,
                        null,
                        actorUserId,
                        "AUTOMATION_PROJECT_DONE",
                        $"Automation \"{rule.RuleName}\" marked project Complete",
                        ct);
                    if (project.TaskMasterId > 0)
                    {
                        await SendRealtimeNoteAsync(
                            project.TaskMasterId,
                            "PROJECT_COMPLETED",
                            "Project Automatically Completed",
                            $"All subtasks in \"{project.TaskName}\" are done — project marked Complete!",
                            $"/projects/{project.TaskId}/subtasks",
                            ct);
                    }
                    await _power.RecordAutomationTriggerAsync(rule.RuleId, ct);
                }
            }
        }
    }

    private static DateTime AdvanceDate(DateTime dt, string pattern) =>
        pattern.ToUpperInvariant() switch
        {
            "DAILY" => dt.AddDays(1),
            "WEEKLY" => dt.AddDays(7),
            "MONTHLY" => dt.AddMonths(1),
            _ => dt.AddDays(7)
        };

    private async Task SendRealtimeNoteAsync(int userId, string type, string title, string message, string linkUrl, CancellationToken ct)
    {
        var note = new Notification
        {
            UserId = userId,
            Type = type,
            Title = title,
            Message = message,
            LinkUrl = linkUrl
        };
        note.NotificationId = await _notifications.CreateAsync(note, ct);
        await _realtime.NotifyUserAsync(_tenant.ClientCode, userId, note, ct);
    }
}
