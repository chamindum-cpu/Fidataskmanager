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
        QuerySpAsync<WorkLog>("dbo.usp_FidaTM_WorkLog_GetBySubTask", new { SubTaskId = subTaskId }, ct);

    public Task<WorkLog?> GetActiveTimerAsync(int subTaskId, int userId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<WorkLog>("dbo.usp_FidaTM_WorkLog_GetActiveTimer", new { SubTaskId = subTaskId, UserId = userId }, ct);

    public Task<WorkLog?> GetByIdAsync(int workLogId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<WorkLog>("dbo.usp_FidaTM_WorkLog_GetById", new { WorkLogId = workLogId }, ct);

    public Task<int> StartAsync(WorkLog log, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_WorkLog_Start", new { log.SubTaskId, log.UserId, log.StartTime, log.EndTime }, ct);

    public Task UpdateAsync(WorkLog log, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_WorkLog_Update", new { log.WorkLogId, log.StartTime, log.EndTime }, ct);
}
