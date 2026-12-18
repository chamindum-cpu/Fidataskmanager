using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class ClientRepository : TenantRepositoryBase, IClientRepository
{
    private readonly IMemoryCache _cache;
    private readonly ITenantContext _tenant;

    public ClientRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options, IMemoryCache cache, ITenantContext tenant)
        : base(factory, options)
    {
        _cache = cache;
        _tenant = tenant;
    }

    private string ClientsCacheKey => $"{_tenant.ClientCode}:clients";

    public async Task<IReadOnlyList<Client>> GetAllAsync(CancellationToken ct = default)
    {
        if (_cache.TryGetValue(ClientsCacheKey, out IReadOnlyList<Client>? cached) && cached is not null)
            return cached;

        var rows = await QuerySpAsync<Client>("dbo.usp_FidaTM_Client_GetAll", null, ct);
        _cache.Set(ClientsCacheKey, rows, TimeSpan.FromMinutes(2));
        return rows;
    }

    public Task<Client?> GetByIdAsync(int clientId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<Client>("dbo.usp_FidaTM_Client_GetById", new { ClientId = clientId }, ct);

    public async Task<int> CreateAsync(Client c, CancellationToken ct = default)
    {
        var id = await ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Client_Create", new { c.ClientName, c.ClientCode, c.Address }, ct);
        _cache.Remove(ClientsCacheKey);
        return id;
    }

    public async Task UpdateAsync(Client c, CancellationToken ct = default)
    {
        await ExecuteSpAsync("dbo.usp_FidaTM_Client_Update", new { c.ClientId, c.ClientName, c.ClientCode, c.Address, c.IsActive }, ct);
        _cache.Remove(ClientsCacheKey);
    }

    public Task<IReadOnlyList<ClientContact>> GetContactsAsync(int clientId, CancellationToken ct = default) =>
        QuerySpAsync<ClientContact>("dbo.usp_FidaTM_ClientContact_GetByClient", new { ClientId = clientId }, ct);

    public Task<int> AddContactAsync(ClientContact c, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_ClientContact_Add", new { c.ClientId, c.FullName, c.Email }, ct);

    public Task DeleteContactAsync(int contactId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_ClientContact_Delete", new { ContactId = contactId }, ct);
}
