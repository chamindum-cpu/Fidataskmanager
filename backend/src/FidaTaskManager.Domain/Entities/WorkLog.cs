using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class WorkLog : BaseEntity
{
    public int WorkLogId { get => Id; set => Id = value; }
    public int SubTaskId { get; set; }
    public int UserId { get; set; }
    public string? UserFullName { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public int? DurationSeconds { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public void Stop(DateTime utcEndTime, string? notes = null)
    {
        EndTime = utcEndTime;
        DurationSeconds = Math.Max(0, (int)(utcEndTime - StartTime).TotalSeconds);
        if (!string.IsNullOrWhiteSpace(notes)) Notes = notes;
    }
}
