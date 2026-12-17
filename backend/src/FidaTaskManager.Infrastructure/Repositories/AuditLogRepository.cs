using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class AuditLogRepository : TenantRepositoryBase, IAuditLogRepository
{
    public AuditLogRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task WriteAsync(AuditLog log, CancellationToken ct = default) =>
        ExecuteAsync("""
            INSERT INTO dbo.AuditLogs (UserId, Action, EntityType, EntityId, OldValuesJson, NewValuesJson, IpAddress, UserAgent)
            VALUES (@UserId, @Action, @EntityType, @EntityId, @OldValuesJson, @NewValuesJson, @IpAddress, @UserAgent)
            """, log, ct);

    public Task<IReadOnlyList<AuditLog>> GetRecentAsync(int take = 100, CancellationToken ct = default) =>
        QueryAsync<AuditLog>("SELECT TOP (@Take) * FROM dbo.AuditLogs ORDER BY CreatedAt DESC",
            new { Take = Math.Clamp(take, 1, 500) }, ct);
}
