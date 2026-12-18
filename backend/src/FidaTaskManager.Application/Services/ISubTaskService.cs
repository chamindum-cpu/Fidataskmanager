using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface ISubTaskService
{
    Task<IReadOnlyList<SubTask>> GetByTaskIdAsync(int taskId, CancellationToken ct = default);
    Task<IReadOnlyList<SubTask>> GetMySubTasksAsync(int userId, CancellationToken ct = default);
    Task<IReadOnlyList<SubTask>> GetRecentProgressAsync(int page, int pageSize, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default);
    Task<SubTask> GetByIdAsync(int subTaskId, CancellationToken ct = default);
    Task<int> CreateAsync(CreateSubTaskRequest request, int currentUserId, CancellationToken ct = default);
    Task UpdateAsync(int subTaskId, UpdateSubTaskRequest request, int currentUserId = 0, CancellationToken ct = default);
    Task UpdateProgressAsync(int subTaskId, int percentage, int currentUserId = 0, CancellationToken ct = default);
    Task UpdateScheduleAsync(int subTaskId, UpdateSubTaskScheduleRequest request, CancellationToken ct = default);
    Task ReplaceAssigneesAsync(int subTaskId, IReadOnlyCollection<int> userIds, int currentUserId, CancellationToken ct = default);
    Task ReplaceDependenciesAsync(int subTaskId, IReadOnlyCollection<int> dependsOnIds, CancellationToken ct = default);
    Task ReorderAsync(int subTaskId, int sortOrder, CancellationToken ct = default);
    Task DeleteAsync(int subTaskId, CancellationToken ct = default);
}
