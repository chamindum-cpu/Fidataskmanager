using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ICommentRepository
{
    Task<IReadOnlyList<TaskComment>> GetByTaskOrSubTaskAsync(int? taskId, int? subTaskId, CancellationToken ct = default);
    Task<int> CreateAsync(TaskComment comment, CancellationToken ct = default);
}
