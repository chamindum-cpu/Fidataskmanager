using System.Data;
using Dapper;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

/// <summary>
/// Abstract base repository encapsulating parameterized Dapper queries on the resolved tenant DB.
/// </summary>
public abstract class TenantRepositoryBase
{
    private readonly ITenantConnectionFactory _connectionFactory;
    private readonly int _commandTimeout;

    protected TenantRepositoryBase(
        ITenantConnectionFactory connectionFactory,
        IOptions<DatabaseOptions> options)
    {
        _connectionFactory = connectionFactory;
        _commandTimeout = options.Value.CommandTimeoutSeconds;
    }

    protected IDbConnection OpenConnection() => _connectionFactory.CreateTenantConnection();

    protected async Task<T?> QuerySingleOrDefaultAsync<T>(string sql, object? param = null, CancellationToken ct = default)
    {
        using var conn = OpenConnection();
        var cmd = new CommandDefinition(sql, param, commandTimeout: _commandTimeout, cancellationToken: ct);
        return await conn.QuerySingleOrDefaultAsync<T>(cmd);
    }

    protected async Task<IReadOnlyList<T>> QueryAsync<T>(string sql, object? param = null, CancellationToken ct = default)
    {
        using var conn = OpenConnection();
        var cmd = new CommandDefinition(sql, param, commandTimeout: _commandTimeout, cancellationToken: ct);
        var result = await conn.QueryAsync<T>(cmd);
        return result.AsList();
    }

    protected async Task<int> ExecuteAsync(string sql, object? param = null, CancellationToken ct = default)
    {
        using var conn = OpenConnection();
        var cmd = new CommandDefinition(sql, param, commandTimeout: _commandTimeout, cancellationToken: ct);
        return await conn.ExecuteAsync(cmd);
    }

    protected async Task<T> ExecuteScalarAsync<T>(string sql, object? param = null, CancellationToken ct = default)
    {
        using var conn = OpenConnection();
        var cmd = new CommandDefinition(sql, param, commandTimeout: _commandTimeout, cancellationToken: ct);
        var value = await conn.ExecuteScalarAsync<T>(cmd);
        return value!;
    }
}
