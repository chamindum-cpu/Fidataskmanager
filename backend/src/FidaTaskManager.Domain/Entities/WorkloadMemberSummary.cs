namespace FidaTaskManager.Domain.Entities;

public sealed class WorkloadMemberSummary
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public int ActiveSubTasks { get; set; }
    public int CompletedSubTasks { get; set; }
    public int OverdueSubTasks { get; set; }
    public decimal ActiveEstimatedHours { get; set; }
    public int TotalSprintPoints { get; set; }
    public decimal TotalLoggedHours { get; set; }
}
