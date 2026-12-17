using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class HolidayRepository : TenantRepositoryBase, IHolidayRepository
{
    public HolidayRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<Holiday>> GetAllAsync(CancellationToken ct = default) =>
        QueryAsync<Holiday>("""
            SELECT HolidayId, HolidayName AS Name, HolidayDate,
                   COALESCE(IsRecurring, CAST(0 AS BIT)) AS IsRecurring, COALESCE(CreatedDate, GETUTCDATE()) AS CreatedAt
            FROM dbo.Holiday ORDER BY HolidayDate ASC
            """, null, ct);

    public Task<int> CreateAsync(Holiday holiday, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.Holiday (HolidayName, HolidayDate, IsRecurring, CreatedDate)
            OUTPUT INSERTED.HolidayId VALUES (@Name, @HolidayDate, @IsRecurring, GETUTCDATE())
            """, holiday, ct);

    public Task DeleteAsync(int holidayId, CancellationToken ct = default) =>
        ExecuteAsync("DELETE FROM dbo.Holiday WHERE HolidayId = @HolidayId", new { HolidayId = holidayId }, ct);
}
