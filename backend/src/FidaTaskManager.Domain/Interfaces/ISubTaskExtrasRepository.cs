using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ISubTaskExtrasRepository
{
    Task<IReadOnlyList<ChecklistItem>> GetChecklistsAsync(int subTaskId, CancellationToken ct = default);
    Task<int> AddChecklistAsync(int subTaskId, string title, int createdBy, CancellationToken ct = default);
    Task ToggleChecklistAsync(int checklistItemId, bool isChecked, CancellationToken ct = default);
    Task DeleteChecklistAsync(int checklistItemId, CancellationToken ct = default);

    Task<IReadOnlyList<TaskWatcher>> GetWatchersAsync(int subTaskId, CancellationToken ct = default);
    Task<bool> ToggleWatcherAsync(int subTaskId, int userId, CancellationToken ct = default);

    Task<IReadOnlyList<TaskActivityItem>> GetActivityAsync(int? taskId, int? subTaskId, int take = 50, CancellationToken ct = default);
    Task WriteActivityAsync(int? taskId, int? subTaskId, int userId, string actionType, string summary, CancellationToken ct = default);

    Task<IReadOnlyList<EnrichedComment>> GetEnrichedCommentsAsync(int subTaskId, CancellationToken ct = default);
    Task UpsertCommentMetaAsync(int commentId, int? parentCommentId, string? mentionsCsv, string reactionsJson, CancellationToken ct = default);

    Task<IReadOnlyList<SubTaskExtendedMeta>> GetMetaByTaskAsync(int taskId, CancellationToken ct = default);
    Task<SubTaskExtendedMeta> GetMetaBySubTaskAsync(int subTaskId, CancellationToken ct = default);
    Task UpsertMetaAsync(SubTaskExtendedMeta meta, CancellationToken ct = default);

    Task BulkActionAsync(IReadOnlyCollection<int> subTaskIds, string action, int? intValue, DateTime? dateValue, CancellationToken ct = default);
}
