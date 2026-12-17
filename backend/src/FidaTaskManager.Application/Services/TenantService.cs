using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class TenantService : ITenantService
{
    private readonly ITenantRepository _tenants;

    public TenantService(ITenantRepository tenants) => _tenants = tenants;

    public async Task<TenantBrandingDto> GetBrandingAsync(string clientCode, CancellationToken ct = default)
    {
        var tenant = await _tenants.GetByClientCodeAsync(clientCode, ct) ?? throw new NotFoundException("Tenant", clientCode);
        return new TenantBrandingDto(tenant.ClientCode, tenant.ClientName, tenant.CustomerLogo, tenant.DefaultTheme);
    }

    public Task<IReadOnlyList<TenantInfo>> GetAllActiveAsync(CancellationToken ct = default) =>
        _tenants.GetAllActiveAsync(ct);

    public async Task<int> CreateTenantAsync(CreateTenantRequest request, CancellationToken ct = default)
    {
        var existing = await _tenants.GetByClientCodeAsync(request.ClientCode, ct);
        if (existing is not null)
            throw new ConflictDomainException($"ClientCode '{request.ClientCode}' already exists.");

        return await _tenants.CreateAsync(new TenantInfo
        {
            ClientCode = request.ClientCode.Trim().ToUpperInvariant(),
            ClientName = request.ClientName.Trim(),
            DatabaseName = request.DatabaseName.Trim(),
            CustomerLogo = request.CustomerLogo,
            DefaultTheme = request.DefaultTheme,
            MaxUsers = request.MaxUsers,
            IsActive = true
        }, ct);
    }
}
