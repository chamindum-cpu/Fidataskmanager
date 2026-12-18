using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ISubTaskRepository
{
    Task<IReadOnlyList<SubTask>> GetByTaskIdAsync(int taskId, CancellationToken ct = default);
    Task<IReadOnlyList<SubTask>> GetByAssigneeAsync(int userId, CancellationToken ct = default);
    Task<IReadOnlyList<SubTask>> GetRecentProgressAsync(int page, int pageSize, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default);
    Task<SubTask?> GetByIdAsync(int subTaskId, CancellationToken ct = default);
    Task<int> CreateAsync(SubTask subTask, CancellationToken ct = default);
    Task UpdateAsync(SubTask subTask, CancellationToken ct = default);
    Task UpdateProgressAsync(int subTaskId, int percentage, bool isComplete, int statusId, DateTime? actualStart, DateTime? actualEnd, CancellationToken ct = default);
    Task UpdateScheduleAsync(int subTaskId, DateTime startDate, DateTime endDate, DateTime? actualStartDate, DateTime? actualEndDate, CancellationToken ct = default);
    Task ReorderAsync(int subTaskId, int newSortOrder, CancellationToken ct = default);
    Task SoftDeleteAsync(int subTaskId, CancellationToken ct = default);
    Task<IReadOnlyList<User>> GetAssigneesAsync(int subTaskId, CancellationToken ct = default);
    Task ReplaceAssigneesAsync(int subTaskId, IReadOnlyCollection<int> userIds, CancellationToken ct = default);
    Task<IReadOnlyList<SubTaskDependency>> GetDependenciesByTaskIdAsync(int taskId, CancellationToken ct = default);
    Task ReplaceDependenciesAsync(int subTaskId, IReadOnlyCollection<int> dependsOnIds, CancellationToken ct = default);
}
