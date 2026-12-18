using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class HolidayRepository : TenantRepositoryBase, IHolidayRepository
{
    private readonly IMemoryCache _cache;
    private readonly ITenantContext _tenant;

    public HolidayRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options, IMemoryCache cache, ITenantContext tenant)
        : base(factory, options)
    {
        _cache = cache;
        _tenant = tenant;
    }

    private string HolidaysCacheKey => $"{_tenant.ClientCode}:holidays";

    public async Task<IReadOnlyList<Holiday>> GetAllAsync(CancellationToken ct = default)
    {
        if (_cache.TryGetValue(HolidaysCacheKey, out IReadOnlyList<Holiday>? cached) && cached is not null)
            return cached;

        var rows = await QuerySpAsync<Holiday>("dbo.usp_FidaTM_Holiday_GetAll", null, ct);
        _cache.Set(HolidaysCacheKey, rows, TimeSpan.FromMinutes(5));
        return rows;
    }

    public async Task<int> CreateAsync(Holiday h, CancellationToken ct = default)
    {
        var id = await ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Holiday_Create", new { h.Name, h.HolidayDate, h.IsRecurring }, ct);
        _cache.Remove(HolidaysCacheKey);
        return id;
    }

    public async Task DeleteAsync(int holidayId, CancellationToken ct = default)
    {
        await ExecuteSpAsync("dbo.usp_FidaTM_Holiday_Delete", new { HolidayId = holidayId }, ct);
        _cache.Remove(HolidaysCacheKey);
    }
}
