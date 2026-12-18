namespace FidaTaskManager.Domain.Entities;

public sealed class RoleDefinition
{
    public int RoleId { get; set; }
    public string RoleName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsSystem { get; set; }
}
