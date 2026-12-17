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

        if (_cache.TryGetValue(cacheKey, out TenantInfo? cached))
            return cached;

        const string sql = """
            SELECT Id, ClientCode, ClientName, DatabaseName, CustomerLogo, DefaultTheme, MaxUsers, IsActive, CreatedAt, UpdatedAt
            FROM dbo.ClientDatabaseTaskManager
            WHERE UPPER(ClientCode) = @ClientCode AND IsActive = 1
            """;

        using var conn = _centralFactory.CreateCentralConnection();
        var tenant = await conn.QuerySingleOrDefaultAsync<TenantInfo>(
            new CommandDefinition(sql, new { ClientCode = normalized }, cancellationToken: ct));

        if (tenant is not null)
        {
            _cache.Set(cacheKey, tenant, TimeSpan.FromMinutes(5));
        }

        return tenant;
    }

    public async Task<IReadOnlyList<TenantInfo>> GetAllActiveAsync(CancellationToken ct = default)
    {
        const string sql = """
            SELECT Id, ClientCode, ClientName, DatabaseName, CustomerLogo, DefaultTheme, MaxUsers, IsActive, CreatedAt, UpdatedAt
            FROM dbo.ClientDatabaseTaskManager
            WHERE IsActive = 1
            ORDER BY ClientName
            """;

        using var conn = _centralFactory.CreateCentralConnection();
        var rows = await conn.QueryAsync<TenantInfo>(new CommandDefinition(sql, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<int> CreateAsync(TenantInfo tenant, CancellationToken ct = default)
    {
        const string sql = """
            INSERT INTO dbo.ClientDatabaseTaskManager (ClientCode, ClientName, DatabaseName, CustomerLogo, DefaultTheme, MaxUsers, IsActive)
            OUTPUT INSERTED.Id
            VALUES (@ClientCode, @ClientName, @DatabaseName, @CustomerLogo, @DefaultTheme, @MaxUsers, @IsActive)
            """;

        using var conn = _centralFactory.CreateCentralConnection();
        var id = await conn.ExecuteScalarAsync<int>(new CommandDefinition(sql, tenant, cancellationToken: ct));
        _cache.Remove($"tenant:{tenant.ClientCode.Trim().ToUpperInvariant()}");
        return id;
    }

    public async Task UpdateAsync(TenantInfo tenant, CancellationToken ct = default)
    {
        const string sql = """
            UPDATE dbo.ClientDatabaseTaskManager
            SET ClientName = @ClientName,
                DatabaseName = @DatabaseName,
                CustomerLogo = @CustomerLogo,
                DefaultTheme = @DefaultTheme,
                MaxUsers = @MaxUsers,
                IsActive = @IsActive,
                UpdatedAt = SYSUTCDATETIME()
            WHERE Id = @Id
            """;

        using var conn = _centralFactory.CreateCentralConnection();
        await conn.ExecuteAsync(new CommandDefinition(sql, tenant, cancellationToken: ct));
        _cache.Remove($"tenant:{tenant.ClientCode.Trim().ToUpperInvariant()}");
    }
}
