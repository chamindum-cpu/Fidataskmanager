using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class ProjectTemplate : AuditableEntity
{
    public int TemplateId { get => Id; set => Id = value; }
    public string TemplateName { get; set; } = string.Empty;
    public string Section { get; set; } = string.Empty;
    public string TimeRange { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? ExcludedHolidayIdsJson { get; set; }
    public string StructureJson { get; set; } = "[]";
    public int CreatedBy { get; set; }
}
