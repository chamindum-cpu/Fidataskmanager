using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class SubTaskService : ISubTaskService
{
    private readonly ISubTaskRepository _subTasks;
    private readonly INotificationRepository _notifications;
    private readonly IRealtimeNotifier _realtime;
    private readonly ITenantContext _tenant;
    private readonly IHtmlSanitizerService _sanitizer;
    private readonly IAutomationEngine _automations;

    public SubTaskService(
        ISubTaskRepository subTasks,
        INotificationRepository notifications,
        IRealtimeNotifier realtime,
        ITenantContext tenant,
        IHtmlSanitizerService sanitizer,
        IAutomationEngine automations)
    {
        _subTasks = subTasks;
        _notifications = notifications;
        _realtime = realtime;
        _tenant = tenant;
        _sanitizer = sanitizer;
        _automations = automations;
    }

    public Task<IReadOnlyList<SubTask>> GetByTaskIdAsync(int taskId, CancellationToken ct = default) => _subTasks.GetByTaskIdAsync(taskId, ct);
    public Task<IReadOnlyList<SubTask>> GetMySubTasksAsync(int userId, CancellationToken ct = default) => _subTasks.GetByAssigneeAsync(userId, ct);
    public Task<IReadOnlyList<SubTask>> GetRecentProgressAsync(int page, int pageSize, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default) => _subTasks.GetRecentProgressAsync(page, pageSize, viewerUserId, viewerRole, ct);
    public async Task<SubTask> GetByIdAsync(int subTaskId, CancellationToken ct = default) => await _subTasks.GetByIdAsync(subTaskId, ct) ?? throw new NotFoundException("SubTask", subTaskId);

    public async Task<int> CreateAsync(CreateSubTaskRequest request, int currentUserId, CancellationToken ct = default)
    {
        var id = await _subTasks.CreateAsync(new SubTask
        {
            TaskId = request.TaskId,
            ParentSubTaskId = request.ParentSubTaskId,
            SubTaskName = request.SubTaskName.Trim(),
            PriorityId = request.PriorityId,
            StatusId = request.IsComplete ? 3 : 1,
            WeightageValue = request.WeightageValue,
            CompletionPercentage = request.IsComplete ? 100 : 0,
            IsComplete = request.IsComplete,
            IsBudgeted = request.IsBudgeted,
            BudgetValue = request.BudgetValue,
            UnitId = request.UnitId,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            Description = request.Description,
            RichDescription = _sanitizer.Sanitize(request.RichDescription)
        }, ct);

        if (request.AssigneeIds is { Count: > 0 }) await ReplaceAssigneesAsync(id, request.AssigneeIds, currentUserId, ct);
        if (request.DependencyIds is { Count: > 0 }) await _subTasks.ReplaceDependenciesAsync(id, request.DependencyIds, ct);

        var created = await _subTasks.GetByIdAsync(id, ct);
        if (created is not null)
        {
            await _automations.OnSubTaskCreatedAsync(created, currentUserId, ct);
        }
        return id;
    }

    public async Task UpdateAsync(int subTaskId, UpdateSubTaskRequest request, int currentUserId = 0, CancellationToken ct = default)
    {
        var existing = await GetByIdAsync(subTaskId, ct);
        var wasComplete = existing.IsComplete || existing.CompletionPercentage >= 100;
        var prevPct = existing.CompletionPercentage;

        existing.SubTaskName = request.SubTaskName.Trim();
        existing.PriorityId = request.PriorityId;
        existing.DeveloperPriorityId = request.DeveloperPriorityId;
        existing.StatusId = request.StatusId;
        existing.WeightageValue = request.WeightageValue;
        existing.CompletionPercentage = Math.Clamp(request.CompletionPercentage, 0, 100);
        existing.IsComplete = request.IsComplete || existing.CompletionPercentage == 100;
        existing.IsBudgeted = request.IsBudgeted;
        existing.BudgetValue = request.BudgetValue;
        existing.AchievedValue = request.AchievedValue;
        existing.UnitId = request.UnitId;
        existing.StartDate = request.StartDate;
        existing.EndDate = request.EndDate;
        existing.ActualStartDate = request.ActualStartDate;
        existing.ActualEndDate = request.ActualEndDate;
        existing.Description = request.Description;
        existing.RichDescription = _sanitizer.Sanitize(request.RichDescription);

        await _subTasks.UpdateAsync(existing, ct);

        var newlyCompleted = !wasComplete && existing.IsComplete;
        if (newlyCompleted || existing.CompletionPercentage != prevPct)
        {
            await _automations.OnSubTaskProgressChangedAsync(existing, newlyCompleted, currentUserId, ct);
        }
    }

    public async Task UpdateProgressAsync(int subTaskId, int percentage, int currentUserId = 0, CancellationToken ct = default)
    {
        var existing = await GetByIdAsync(subTaskId, ct);
        var wasComplete = existing.IsComplete || existing.CompletionPercentage >= 100;
        existing.ApplyProgress(percentage);
        await _subTasks.UpdateProgressAsync(subTaskId, existing.CompletionPercentage, existing.IsComplete, existing.StatusId, existing.ActualStartDate, existing.ActualEndDate, ct);

        var newlyCompleted = !wasComplete && existing.IsComplete;
        await _automations.OnSubTaskProgressChangedAsync(existing, newlyCompleted, currentUserId, ct);
    }

    public async Task UpdateScheduleAsync(int subTaskId, UpdateSubTaskScheduleRequest request, CancellationToken ct = default)
    {
        if (request.EndDate < request.StartDate)
            throw new ValidationDomainException("End date & time must be on or after start date & time.");

        _ = await GetByIdAsync(subTaskId, ct);
        await _subTasks.UpdateScheduleAsync(subTaskId, request.StartDate, request.EndDate, request.ActualStartDate, request.ActualEndDate, ct);
    }

    public async Task ReplaceAssigneesAsync(int subTaskId, IReadOnlyCollection<int> userIds, int currentUserId, CancellationToken ct = default)
    {
        var st = await GetByIdAsync(subTaskId, ct);
        await _subTasks.ReplaceAssigneesAsync(subTaskId, userIds, ct);

        foreach (var uid in userIds.Where(u => u != currentUserId).Distinct())
        {
            var note = new Notification { UserId = uid, Type = "TASK_ASSIGNED", Title = "New Subtask Assigned", Message = $"You were assigned to \"{st.SubTaskName}\".", LinkUrl = $"/subtasks/{subTaskId}" };
            note.NotificationId = await _notifications.CreateAsync(note, ct);
            await _realtime.NotifyUserAsync(_tenant.ClientCode, uid, note, ct);
        }
    }

    public Task ReplaceDependenciesAsync(int subTaskId, IReadOnlyCollection<int> dependsOnIds, CancellationToken ct = default) => _subTasks.ReplaceDependenciesAsync(subTaskId, dependsOnIds, ct);
    public Task ReorderAsync(int subTaskId, int sortOrder, CancellationToken ct = default) => _subTasks.ReorderAsync(subTaskId, sortOrder, ct);
    public Task DeleteAsync(int subTaskId, CancellationToken ct = default) => _subTasks.SoftDeleteAsync(subTaskId, ct);
}
