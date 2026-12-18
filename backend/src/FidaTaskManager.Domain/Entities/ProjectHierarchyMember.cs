namespace FidaTaskManager.Domain.Entities;

public sealed class ProjectHierarchyMember
{
    public int HierarchyId { get; set; }
    public int TaskId { get; set; }
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string RoleName { get; set; } = "Staff";
    public int HierarchyLevel { get; set; } = 3;
    public string RoleTitle { get; set; } = "Team Member";
    public bool CanManageGantt { get; set; }
    public DateTime AssignedAt { get; set; }
}
