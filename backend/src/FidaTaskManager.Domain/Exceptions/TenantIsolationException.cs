namespace FidaTaskManager.Domain.Exceptions;

public sealed class TenantIsolationException : DomainException
{
    public TenantIsolationException(string message = "Cross-tenant access denied.")
        : base(message, 403, "TENANT_ISOLATION_VIOLATION") { }
}
