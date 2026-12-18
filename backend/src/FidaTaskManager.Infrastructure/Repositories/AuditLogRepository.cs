using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class AuditLogRepository : TenantRepositoryBase, IAuditLogRepository
{
    public AuditLogRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task WriteAsync(AuditLog l, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_AuditLog_Write", new
        {
            l.UserId, l.Action, l.EntityType, l.EntityId, l.OldValuesJson, l.NewValuesJson, l.IpAddress, l.UserAgent
        }, ct);

    public Task<IReadOnlyList<AuditLog>> GetRecentAsync(int take = 100, CancellationToken ct = default) =>
        QuerySpAsync<AuditLog>("dbo.usp_FidaTM_AuditLog_GetRecent", new { Take = take }, ct);
}
