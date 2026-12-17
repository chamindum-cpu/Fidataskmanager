using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class SubTaskDependency : BaseEntity
{
    public int DependencyId { get => Id; set => Id = value; }
    public int SubTaskId { get; set; }
    public int DependsOnSubTaskId { get; set; }
    public string DependencyType { get; set; } = "FS";
    public int LagDays { get; set; }
}
