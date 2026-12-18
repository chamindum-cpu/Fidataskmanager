namespace FidaTaskManager.Domain.Entities;

public sealed class UserPermissionOverride
{
    public int UserId { get; set; }
    public string PermissionCode { get; set; } = string.Empty;
    public string Effect { get; set; } = string.Empty;
    public int? UpdatedBy { get; set; }
    public DateTime UpdatedAt { get; set; }
}
