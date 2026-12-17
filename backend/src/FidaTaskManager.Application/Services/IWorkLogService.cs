using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface IWorkLogService
{
    Task<IReadOnlyList<WorkLog>> GetBySubTaskAsync(int subTaskId, CancellationToken ct = default);
    Task<int> StartTimerAsync(int subTaskId, int userId, CancellationToken ct = default);
    Task StopTimerAsync(int subTaskId, int userId, string? notes, CancellationToken ct = default);
    Task UpdateLogAsync(int workLogId, UpdateWorkLogRequest request, int userId, string role, CancellationToken ct = default);
}
