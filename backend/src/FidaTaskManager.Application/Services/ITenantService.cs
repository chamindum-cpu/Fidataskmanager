using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface ITenantService
{
    Task<TenantBrandingDto> GetBrandingAsync(string clientCode, CancellationToken ct = default);
    Task<IReadOnlyList<TenantInfo>> GetAllActiveAsync(CancellationToken ct = default);
    Task<int> CreateTenantAsync(CreateTenantRequest request, CancellationToken ct = default);
}
