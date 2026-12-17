using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IWorkLogRepository
{
    Task<IReadOnlyList<WorkLog>> GetBySubTaskIdAsync(int subTaskId, CancellationToken ct = default);
    Task<WorkLog?> GetActiveTimerAsync(int subTaskId, int userId, CancellationToken ct = default);
    Task<WorkLog?> GetByIdAsync(int workLogId, CancellationToken ct = default);
    Task<int> StartAsync(WorkLog log, CancellationToken ct = default);
    Task UpdateAsync(WorkLog log, CancellationToken ct = default);
}
