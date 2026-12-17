using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class TenantInfo : AuditableEntity
{
    public string ClientCode { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string DatabaseName { get; set; } = string.Empty;
    public string? CustomerLogo { get; set; }
    public string DefaultTheme { get; set; } = "light";
    public int? MaxUsers { get; set; }
    public bool IsActive { get; set; } = true;
}
