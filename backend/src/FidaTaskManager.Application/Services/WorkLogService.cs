using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class WorkLogService : IWorkLogService
{
    private readonly IWorkLogRepository _workLogs;

    public WorkLogService(IWorkLogRepository workLogs) => _workLogs = workLogs;

    public Task<IReadOnlyList<WorkLog>> GetBySubTaskAsync(int subTaskId, CancellationToken ct = default) =>
        _workLogs.GetBySubTaskIdAsync(subTaskId, ct);

    public async Task<int> StartTimerAsync(int subTaskId, int userId, CancellationToken ct = default)
    {
        var active = await _workLogs.GetActiveTimerAsync(subTaskId, userId, ct);
        if (active is not null)
            throw new ConflictDomainException("A timer is already running for this subtask.");

        return await _workLogs.StartAsync(new WorkLog { SubTaskId = subTaskId, UserId = userId, StartTime = DateTime.UtcNow }, ct);
    }

    public async Task StopTimerAsync(int subTaskId, int userId, string? notes, CancellationToken ct = default)
    {
        var active = await _workLogs.GetActiveTimerAsync(subTaskId, userId, ct) ?? throw new NotFoundException("Active WorkLog Timer", subTaskId);
        active.Stop(DateTime.UtcNow, notes);
        await _workLogs.UpdateAsync(active, ct);
    }

    public async Task UpdateLogAsync(int workLogId, UpdateWorkLogRequest request, int userId, string role, CancellationToken ct = default)
    {
        var existing = await _workLogs.GetByIdAsync(workLogId, ct) ?? throw new NotFoundException("WorkLog", workLogId);
        if (existing.UserId != userId && role is not ("SuperAdmin" or "Admin"))
            throw new ForbiddenDomainException("You can only edit your own time logs.");

        existing.StartTime = request.StartTime;
        existing.EndTime = request.EndTime;
        existing.DurationSeconds = request.EndTime.HasValue ? Math.Max(0, (int)(request.EndTime.Value - request.StartTime).TotalSeconds) : null;
        existing.Notes = request.Notes;
        await _workLogs.UpdateAsync(existing, ct);
    }
}
