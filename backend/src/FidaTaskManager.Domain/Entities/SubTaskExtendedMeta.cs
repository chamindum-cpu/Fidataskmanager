namespace FidaTaskManager.Domain.Entities;

public sealed class SubTaskExtendedMeta
{
    public int SubTaskId { get; set; }
    public decimal EstimatedHours { get; set; }
    public int SprintPoints { get; set; }
    public string? SprintName { get; set; }
    public string RecurrencePattern { get; set; } = "NONE";
    public int? CustomStatusId { get; set; }
    public int TrackedSeconds { get; set; }
}
