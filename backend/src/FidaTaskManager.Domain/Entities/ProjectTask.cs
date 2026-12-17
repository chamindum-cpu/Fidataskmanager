using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class ProjectTask : AuditableEntity
{
    public int TaskId { get => Id; set => Id = value; }
    public string TaskName { get; set; } = string.Empty;
    public int TaskMasterId { get; set; }
    public string? TaskMasterName { get; set; }
    public int? ClientId { get; set; }
    public string? ClientName { get; set; }
    public int PriorityId { get; set; } = 2;
    public string? PriorityName { get; set; }
    public int StatusId { get; set; } = 1;
    public string? StatusName { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string? Description { get; set; }
    public string? RichDescription { get; set; }
    public bool IsVisible { get; set; } = true;
    public string? CompanyComment { get; set; }
    public bool IsFidaSuccess { get; set; }
    public DateTime? SuccessUpdatedAt { get; set; }
    public bool IsDeleted { get; set; }

    public void UpdateCompanySignOff(string? comment, bool isSuccess)
    {
        CompanyComment = comment;
        IsFidaSuccess = isSuccess;
        SuccessUpdatedAt = DateTime.UtcNow;
        Touch();
    }
}
