using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class WorkLogRepository : TenantRepositoryBase, IWorkLogRepository
{
    public WorkLogRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<WorkLog>> GetBySubTaskIdAsync(int subTaskId, CancellationToken ct = default) =>
        QueryAsync<WorkLog>("""
            SELECT w.id AS WorkLogId, w.subTaskId AS SubTaskId, w.userId AS UserId, u.UserRegName AS UserFullName,
                   w.start AS StartTime, w.[end] AS EndTime,
                   CASE WHEN w.[end] IS NOT NULL THEN DATEDIFF(SECOND, w.start, w.[end]) ELSE NULL END AS DurationSeconds
            FROM dbo.TimeLogs w
            LEFT JOIN dbo.UserReg u ON u.UserRegId = w.userId
            WHERE w.subTaskId = @SubTaskId
            ORDER BY w.start DESC
            """, new { SubTaskId = subTaskId }, ct);

    public Task<WorkLog?> GetActiveTimerAsync(int subTaskId, int userId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<WorkLog>("""
            SELECT TOP 1 id AS WorkLogId, subTaskId AS SubTaskId, userId AS UserId, start AS StartTime, [end] AS EndTime
            FROM dbo.TimeLogs
            WHERE subTaskId = @SubTaskId AND userId = @UserId AND ([end] IS NULL OR isStopped = 0)
            ORDER BY start DESC
            """, new { SubTaskId = subTaskId, UserId = userId }, ct);

    public Task<WorkLog?> GetByIdAsync(int workLogId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<WorkLog>(
            "SELECT id AS WorkLogId, subTaskId AS SubTaskId, userId AS UserId, start AS StartTime, [end] AS EndTime FROM dbo.TimeLogs WHERE id = @WorkLogId",
            new { WorkLogId = workLogId }, ct);

    public Task<int> StartAsync(WorkLog log, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.TimeLogs (subTaskId, userId, start, [end], isStopped)
            OUTPUT INSERTED.id
            VALUES (@SubTaskId, @UserId, @StartTime, @EndTime, 0)
            """, log, ct);

    public Task UpdateAsync(WorkLog log, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.TimeLogs
            SET start = @StartTime, [end] = @EndTime, isStopped = CASE WHEN @EndTime IS NOT NULL THEN 1 ELSE 0 END
            WHERE id = @WorkLogId
            """, log, ct);
}
