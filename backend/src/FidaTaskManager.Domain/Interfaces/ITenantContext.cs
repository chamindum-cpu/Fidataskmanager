using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ITenantContext
{
    string ClientCode { get; }
    string DatabaseName { get; }
    string ClientName { get; }
    bool IsResolved { get; }
    void SetTenant(TenantInfo tenant);
}
