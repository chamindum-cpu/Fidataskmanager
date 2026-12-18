namespace FidaTaskManager.Domain.Entities;

public sealed class ProjectAccessInfo
{
    public bool CanView { get; set; }
    public bool CanManageGantt { get; set; }
    public int HierarchyLevel { get; set; } = 99;
    public bool IsOwner { get; set; }
}
