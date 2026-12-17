using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Infrastructure.Data;

public sealed class TenantContext : ITenantContext
{
    public string ClientCode { get; private set; } = string.Empty;
    public string DatabaseName { get; private set; } = string.Empty;
    public string ClientName { get; private set; } = string.Empty;
    public bool IsResolved { get; private set; }

    public void SetTenant(TenantInfo tenant)
    {
        ArgumentNullException.ThrowIfNull(tenant);
        ClientCode = tenant.ClientCode;
        DatabaseName = tenant.DatabaseName;
        ClientName = tenant.ClientName;
        IsResolved = true;
    }
}
