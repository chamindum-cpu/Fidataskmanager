using System.Data;
using Dapper;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Caching.Memory;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class TenantRepository : ITenantRepository
{
    private readonly ICentralDbConnectionFactory _centralFactory;
    private readonly IMemoryCache _cache;

    public TenantRepository(ICentralDbConnectionFactory centralFactory, IMemoryCache cache)
    {
        _centralFactory = centralFactory;
        _cache = cache;
    }

    public async Task<TenantInfo?> GetByClientCodeAsync(string clientCode, CancellationToken ct = default)
    {
        var normalized = clientCode.Trim().ToUpperInvariant();
        var cacheKey = $"tenant:{normalized}";
        if (_cache.TryGetValue(cacheKey, out TenantInfo? cached)) return cached;

        using var conn = _centralFactory.CreateCentralConnection();
        var tenant = await conn.QuerySingleOrDefaultAsync<TenantInfo>(new CommandDefinition(
            "dbo.usp_FidaTM_Tenant_GetByClientCode",
            new { ClientCode = normalized },
            commandType: CommandType.StoredProcedure,
            cancellationToken: ct));

        if (tenant is not null) _cache.Set(cacheKey, tenant, TimeSpan.FromMinutes(5));
        return tenant;
    }

    public async Task<IReadOnlyList<TenantInfo>> GetAllActiveAsync(CancellationToken ct = default)
    {
        using var conn = _centralFactory.CreateCentralConnection();
        var rows = await conn.QueryAsync<TenantInfo>(new CommandDefinition(
            "dbo.usp_FidaTM_Tenant_GetAllActive",
            commandType: CommandType.StoredProcedure,
            cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<int> CreateAsync(TenantInfo tenant, CancellationToken ct = default)
    {
        using var conn = _centralFactory.CreateCentralConnection();
        var id = await conn.ExecuteScalarAsync<int>(new CommandDefinition(
            "dbo.usp_FidaTM_Tenant_Create",
            new { tenant.ClientCode, tenant.ClientName, tenant.DatabaseName, tenant.CustomerLogo, tenant.DefaultTheme, tenant.MaxUsers, tenant.IsActive },
            commandType: CommandType.StoredProcedure,
            cancellationToken: ct));
        _cache.Remove($"tenant:{tenant.ClientCode.Trim().ToUpperInvariant()}");
        return id;
    }

    public async Task UpdateAsync(TenantInfo tenant, CancellationToken ct = default)
    {
        using var conn = _centralFactory.CreateCentralConnection();
        await conn.ExecuteAsync(new CommandDefinition(
            "dbo.usp_FidaTM_Tenant_Update",
            new { tenant.Id, tenant.ClientName, tenant.DatabaseName, tenant.CustomerLogo, tenant.DefaultTheme, tenant.MaxUsers, tenant.IsActive },
            commandType: CommandType.StoredProcedure,
            cancellationToken: ct));
        _cache.Remove($"tenant:{tenant.ClientCode.Trim().ToUpperInvariant()}");
    }
}
