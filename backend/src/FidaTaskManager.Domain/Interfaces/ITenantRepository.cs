using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ITenantRepository
{
    Task<TenantInfo?> GetByClientCodeAsync(string clientCode, CancellationToken ct = default);
    Task<IReadOnlyList<TenantInfo>> GetAllActiveAsync(CancellationToken ct = default);
    Task<int> CreateAsync(TenantInfo tenant, CancellationToken ct = default);
    Task UpdateAsync(TenantInfo tenant, CancellationToken ct = default);
}
