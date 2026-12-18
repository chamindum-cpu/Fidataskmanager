using System.Text.Json;
using System.Text.RegularExpressions;
using FidaTaskManager.Application.DTOs.ClickUp;
using FidaTaskManager.Application.Services;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/subtask-extras")]
public sealed class SubtaskExtrasController : ApiControllerBase
{
    private static readonly Regex MentionRegex = new(@"@([A-Za-z0-9_.\-]+)", RegexOptions.Compiled);

    private readonly ISubTaskExtrasRepository _extras;
    private readonly ISubTaskRepository _subTasks;
    private readonly IProjectService _projects;
    private readonly ICommentRepository _comments;
    private readonly IUserRepository _users;
    private readonly INotificationRepository _notifications;
    private readonly IRealtimeNotifier _realtime;
    private readonly ITenantContext _tenant;
    private readonly IHtmlSanitizerService _sanitizer;

    public SubtaskExtrasController(
        ISubTaskExtrasRepository extras,
        ISubTaskRepository subTasks,
        IProjectService projects,
        ICommentRepository comments,
        IUserRepository users,
        INotificationRepository notifications,
        IRealtimeNotifier realtime,
        ITenantContext tenant,
        IHtmlSanitizerService sanitizer)
    {
        _extras = extras;
        _subTasks = subTasks;
        _projects = projects;
        _comments = comments;
        _users = users;
        _notifications = notifications;
        _realtime = realtime;
        _tenant = tenant;
        _sanitizer = sanitizer;
    }

    private async Task EnsureSubTaskAccessAsync(int subTaskId, CancellationToken ct)
    {
        var st = await _subTasks.GetByIdAsync(subTaskId, ct) ?? throw new NotFoundException("SubTask", subTaskId);
        await _projects.EnsureCanAccessProjectAsync(st.TaskId, CurrentUserId, CurrentUserRole, ct);
    }

    [HttpGet("{subTaskId:int}/checklists")]
    public async Task<IActionResult> GetChecklists(int subTaskId, CancellationToken ct)
    {
        await EnsureSubTaskAccessAsync(subTaskId, ct);
        return Ok(await _extras.GetChecklistsAsync(subTaskId, ct));
    }

    [HttpPost("{subTaskId:int}/checklists")]
    public async Task<IActionResult> AddChecklist(int subTaskId, [FromBody] AddChecklistRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            throw new ValidationDomainException("Checklist item title is required.");

        var id = await _extras.AddChecklistAsync(subTaskId, request.Title.Trim(), CurrentUserId, ct);
        await _extras.WriteActivityAsync(null, subTaskId, CurrentUserId, "CHECKLIST_ADDED", $"Added checklist item \"{request.Title.Trim()}\"", ct);
        return Ok(new { checklistItemId = id });
    }

    [HttpPatch("checklists/{itemId:int}")]
    public async Task<IActionResult> ToggleChecklist(int itemId, [FromBody] ToggleChecklistRequest request, CancellationToken ct)
    {
        await _extras.ToggleChecklistAsync(itemId, request.IsChecked, ct);
        return NoContent();
    }

    [HttpDelete("checklists/{itemId:int}")]
    public async Task<IActionResult> DeleteChecklist(int itemId, CancellationToken ct)
    {
        await _extras.DeleteChecklistAsync(itemId, ct);
        return NoContent();
    }

    [HttpGet("{subTaskId:int}/watchers")]
    public async Task<IActionResult> GetWatchers(int subTaskId, CancellationToken ct) =>
        Ok(await _extras.GetWatchersAsync(subTaskId, ct));

    [HttpPost("{subTaskId:int}/watchers/toggle")]
    public async Task<IActionResult> ToggleWatcher(int subTaskId, CancellationToken ct)
    {
        var isWatching = await _extras.ToggleWatcherAsync(subTaskId, CurrentUserId, ct);
        return Ok(new { isWatching });
    }

    [HttpGet("activity")]
    public async Task<IActionResult> GetActivity([FromQuery] int? taskId, [FromQuery] int? subTaskId, [FromQuery] int take = 50, CancellationToken ct = default) =>
        Ok(await _extras.GetActivityAsync(taskId, subTaskId, Math.Clamp(take, 1, 200), ct));

    [HttpGet("meta/by-project/{taskId:int}")]
    public async Task<IActionResult> GetMetaByProject(int taskId, CancellationToken ct)
    {
        await _projects.EnsureCanAccessProjectAsync(taskId, CurrentUserId, CurrentUserRole, ct);
        return Ok(await _extras.GetMetaByTaskAsync(taskId, ct));
    }

    [HttpGet("{subTaskId:int}/meta")]
    public async Task<IActionResult> GetMetaBySubTask(int subTaskId, CancellationToken ct)
    {
        await EnsureSubTaskAccessAsync(subTaskId, ct);
        return Ok(await _extras.GetMetaBySubTaskAsync(subTaskId, ct));
    }

    [HttpPut("{subTaskId:int}/meta")]
    public async Task<IActionResult> UpsertMeta(int subTaskId, [FromBody] UpdateSubTaskMetaRequest request, CancellationToken ct)
    {
        await _extras.UpsertMetaAsync(new SubTaskExtendedMeta
        {
            SubTaskId = subTaskId,
            EstimatedHours = Math.Max(0m, request.EstimatedHours),
            SprintPoints = Math.Max(0, request.SprintPoints),
            SprintName = string.IsNullOrWhiteSpace(request.SprintName) ? null : request.SprintName.Trim(),
            RecurrencePattern = string.IsNullOrWhiteSpace(request.RecurrencePattern) ? "NONE" : request.RecurrencePattern.ToUpperInvariant(),
            CustomStatusId = request.CustomStatusId
        }, ct);

        await _extras.WriteActivityAsync(
            null,
            subTaskId,
            CurrentUserId,
            "META_UPDATED",
            $"Updated estimates ({request.EstimatedHours}h, {request.SprintPoints} pts, recurrence: {request.RecurrencePattern})",
            ct);

        return NoContent();
    }

    [HttpGet("{subTaskId:int}/comments")]
    public async Task<IActionResult> GetEnrichedComments(int subTaskId, CancellationToken ct) =>
        Ok(await _extras.GetEnrichedCommentsAsync(subTaskId, ct));

    [HttpPost("comments")]
    public async Task<IActionResult> CreateEnrichedComment([FromBody] CreateEnrichedCommentRequest request, CancellationToken ct)
    {
        var cleanHtml = _sanitizer.Sanitize(request.BodyHtml);
        if (string.IsNullOrWhiteSpace(cleanHtml))
            throw new ValidationDomainException("Comment body cannot be empty.");

        var subTask = await _subTasks.GetByIdAsync(request.SubTaskId, ct)
            ?? throw new NotFoundException("SubTask", request.SubTaskId);

        var commentId = await _comments.CreateAsync(new TaskComment
        {
            TaskId = subTask.TaskId,
            SubTaskId = request.SubTaskId,
            UserId = CurrentUserId,
            BodyHtml = cleanHtml,
            AttachmentsJson = request.AttachmentsJson
        }, ct);

        // Parse @username mentions
        var mentionMatches = MentionRegex.Matches(cleanHtml)
            .Select(m => m.Groups[1].Value.Trim())
            .Where(s => s.Length > 0)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

        string? mentionsCsv = mentionMatches.Length > 0 ? string.Join(",", mentionMatches) : null;
        await _extras.UpsertCommentMetaAsync(commentId, request.ParentCommentId, mentionsCsv, "{}", ct);

        await _extras.WriteActivityAsync(
            subTask.TaskId,
            subTask.SubTaskId,
            CurrentUserId,
            request.ParentCommentId.HasValue ? "COMMENT_REPLY" : "COMMENT_ADDED",
            request.ParentCommentId.HasValue
                ? $"Replied in thread on \"{subTask.SubTaskName}\""
                : $"Commented on \"{subTask.SubTaskName}\"",
            ct);

        // Real-time notify mentioned users
        var notifiedUserIds = new HashSet<int> { CurrentUserId };
        if (mentionMatches.Length > 0)
        {
            var allUsers = await _users.GetAllAsync(ct);
            foreach (var handle in mentionMatches)
            {
                var target = allUsers.FirstOrDefault(u =>
                    string.Equals(u.Username, handle, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(u.FullName.Replace(" ", ""), handle, StringComparison.OrdinalIgnoreCase));

                if (target is not null && notifiedUserIds.Add(target.UserId))
                {
                    var note = new Notification
                    {
                        UserId = target.UserId,
                        Type = "MENTION",
                        Title = "You were @mentioned",
                        Message = $"You were mentioned in a comment on \"{subTask.SubTaskName}\".",
                        LinkUrl = $"/projects/{subTask.TaskId}/subtasks"
                    };
                    note.NotificationId = await _notifications.CreateAsync(note, ct);
                    await _realtime.NotifyUserAsync(_tenant.ClientCode, target.UserId, note, ct);
                }
            }
        }

        // Notify Watchers
        var watchers = await _extras.GetWatchersAsync(subTask.SubTaskId, ct);
        foreach (var w in watchers.Where(x => notifiedUserIds.Add(x.UserId)))
        {
            var note = new Notification
            {
                UserId = w.UserId,
                Type = "WATCHER_COMMENT",
                Title = "New Comment on Watched Subtask",
                Message = $"New activity on \"{subTask.SubTaskName}\".",
                LinkUrl = $"/projects/{subTask.TaskId}/subtasks"
            };
            note.NotificationId = await _notifications.CreateAsync(note, ct);
            await _realtime.NotifyUserAsync(_tenant.ClientCode, w.UserId, note, ct);
        }

        return Ok(new { commentId });
    }

    [HttpPost("{subTaskId:int}/comments/{commentId:int}/reactions")]
    public async Task<IActionResult> ToggleReaction(int subTaskId, int commentId, [FromBody] ToggleReactionRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Emoji))
            throw new ValidationDomainException("Emoji is required.");

        var comments = await _extras.GetEnrichedCommentsAsync(subTaskId, ct);
        var target = comments.FirstOrDefault(c => c.CommentId == commentId)
            ?? throw new NotFoundException("Comment", commentId);

        Dictionary<string, List<int>> map;
        try
        {
            map = JsonSerializer.Deserialize<Dictionary<string, List<int>>>(target.ReactionsJson)
                ?? new Dictionary<string, List<int>>();
        }
        catch
        {
            map = new Dictionary<string, List<int>>();
        }

        var emoji = request.Emoji.Trim();
        if (!map.TryGetValue(emoji, out var users))
        {
            users = new List<int>();
            map[emoji] = users;
        }

        if (users.Contains(CurrentUserId))
        {
            users.Remove(CurrentUserId);
            if (users.Count == 0) map.Remove(emoji);
        }
        else
        {
            users.Add(CurrentUserId);
        }

        var updatedJson = JsonSerializer.Serialize(map);
        await _extras.UpsertCommentMetaAsync(commentId, target.ParentCommentId, null, updatedJson, ct);
        return Ok(new { reactionsJson = updatedJson });
    }

    [HttpPost("bulk")]
    public async Task<IActionResult> BulkAction([FromBody] BulkSubTaskActionRequest request, CancellationToken ct)
    {
        if (request.SubTaskIds is null || request.SubTaskIds.Count == 0)
            throw new ValidationDomainException("Select at least one subtask.");

        await _extras.BulkActionAsync(request.SubTaskIds, request.Action, request.IntValue, request.DateValue, ct);
        return NoContent();
    }
}
