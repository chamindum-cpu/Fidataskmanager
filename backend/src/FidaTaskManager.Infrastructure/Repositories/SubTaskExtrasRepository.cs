using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

/// <summary>
/// 100% Stored-Procedure repository for Subtask Checklists, Watchers, Activity Feed,
/// Enriched Comments (threads/reactions), Extended Metadata, and Bulk Subtask Actions.
/// </summary>
public sealed class SubTaskExtrasRepository : TenantRepositoryBase, ISubTaskExtrasRepository
{
    public SubTaskExtrasRepository(ITenantConnectionFactory connectionFactory, IOptions<DatabaseOptions> options)
        : base(connectionFactory, options) { }

    public Task<IReadOnlyList<ChecklistItem>> GetChecklistsAsync(int subTaskId, CancellationToken ct = default) =>
        QuerySpAsync<ChecklistItem>("pm.usp_Checklist_GetBySubTask", new { SubTaskId = subTaskId }, ct);

    public Task<int> AddChecklistAsync(int subTaskId, string title, int createdBy, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("pm.usp_Checklist_Add", new { SubTaskId = subTaskId, Title = title, CreatedBy = createdBy }, ct);

    public Task ToggleChecklistAsync(int checklistItemId, bool isChecked, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Checklist_Toggle", new { ChecklistItemId = checklistItemId, IsChecked = isChecked }, ct);

    public Task DeleteChecklistAsync(int checklistItemId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Checklist_Delete", new { ChecklistItemId = checklistItemId }, ct);

    public Task<IReadOnlyList<TaskWatcher>> GetWatchersAsync(int subTaskId, CancellationToken ct = default) =>
        QuerySpAsync<TaskWatcher>("pm.usp_Watcher_GetBySubTask", new { SubTaskId = subTaskId }, ct);

    public Task<bool> ToggleWatcherAsync(int subTaskId, int userId, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<bool>("pm.usp_Watcher_Toggle", new { SubTaskId = subTaskId, UserId = userId }, ct);

    public Task<IReadOnlyList<TaskActivityItem>> GetActivityAsync(int? taskId, int? subTaskId, int take = 50, CancellationToken ct = default) =>
        QuerySpAsync<TaskActivityItem>("pm.usp_Activity_Get", new { TaskId = taskId, SubTaskId = subTaskId, Take = take }, ct);

    public Task WriteActivityAsync(int? taskId, int? subTaskId, int userId, string actionType, string summary, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Activity_Write", new
        {
            TaskId = taskId,
            SubTaskId = subTaskId,
            UserId = userId,
            ActionType = actionType,
            Summary = summary
        }, ct);

    public Task<IReadOnlyList<EnrichedComment>> GetEnrichedCommentsAsync(int subTaskId, CancellationToken ct = default) =>
        QuerySpAsync<EnrichedComment>("pm.usp_Comment_GetEnriched", new { SubTaskId = subTaskId }, ct);

    public Task UpsertCommentMetaAsync(int commentId, int? parentCommentId, string? mentionsCsv, string reactionsJson, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_CommentMeta_Upsert", new
        {
            CommentId = commentId,
            ParentCommentId = parentCommentId,
            MentionsCsv = mentionsCsv,
            ReactionsJson = reactionsJson
        }, ct);

    public Task<IReadOnlyList<SubTaskExtendedMeta>> GetMetaByTaskAsync(int taskId, CancellationToken ct = default) =>
        QuerySpAsync<SubTaskExtendedMeta>("pm.usp_SubTaskMeta_GetByTask", new { TaskId = taskId }, ct);

    public async Task<SubTaskExtendedMeta> GetMetaBySubTaskAsync(int subTaskId, CancellationToken ct = default) =>
        await QuerySingleOrDefaultSpAsync<SubTaskExtendedMeta>("pm.usp_SubTaskMeta_GetBySubTask", new { SubTaskId = subTaskId }, ct)
        ?? new SubTaskExtendedMeta { SubTaskId = subTaskId };

    public Task UpsertMetaAsync(SubTaskExtendedMeta meta, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_SubTaskMeta_Upsert", new
        {
            meta.SubTaskId,
            meta.EstimatedHours,
            meta.SprintPoints,
            meta.SprintName,
            meta.RecurrencePattern,
            meta.CustomStatusId
        }, ct);

    public Task BulkActionAsync(IReadOnlyCollection<int> subTaskIds, string action, int? intValue, DateTime? dateValue, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_SubTask_BulkAction", new
        {
            SubTaskIdsCsv = string.Join(",", subTaskIds),
            Action = action.ToUpperInvariant(),
            IntValue = intValue,
            DateValue = dateValue
        }, ct);
}
