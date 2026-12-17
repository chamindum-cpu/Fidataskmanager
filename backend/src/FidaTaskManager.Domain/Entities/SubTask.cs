using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class SubTask : AuditableEntity
{
    public int SubTaskId { get => Id; set => Id = value; }
    public int TaskId { get; set; }
    public string? TaskName { get; set; }
    public int? ParentSubTaskId { get; set; }
    public string SubTaskName { get; set; } = string.Empty;
    public int PriorityId { get; set; } = 2;
    public string? PriorityName { get; set; }
    public int? DeveloperPriorityId { get; set; }
    public int StatusId { get; set; } = 1;
    public string? StatusName { get; set; }
    public int? UnitId { get; set; }
    public bool IsBudgeted { get; set; }
    public decimal? BudgetValue { get; set; }
    public decimal? AchievedValue { get; set; }
    public decimal WeightageValue { get; set; } = 1m;
    public int CompletionPercentage { get; set; }
    public bool IsComplete { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public DateTime? ActualStartDate { get; set; }
    public DateTime? ActualEndDate { get; set; }
    public string? Description { get; set; }
    public string? RichDescription { get; set; }
    public string? ImageUrl { get; set; }
    public int SortOrder { get; set; }
    public bool IsDeleted { get; set; }

    public void ApplyProgress(int percentage)
    {
        CompletionPercentage = Math.Clamp(percentage, 0, 100);
        IsComplete = CompletionPercentage == 100;
        if (CompletionPercentage > 0 && ActualStartDate is null)
            ActualStartDate = DateTime.UtcNow;
        if (IsComplete && ActualEndDate is null)
            ActualEndDate = DateTime.UtcNow;
        StatusId = IsComplete ? 3 : (CompletionPercentage > 0 ? 2 : 1);
        Touch();
    }
}
