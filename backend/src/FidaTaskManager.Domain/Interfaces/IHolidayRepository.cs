using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IHolidayRepository
{
    Task<IReadOnlyList<Holiday>> GetAllAsync(CancellationToken ct = default);
    Task<int> CreateAsync(Holiday holiday, CancellationToken ct = default);
    Task DeleteAsync(int holidayId, CancellationToken ct = default);
}
