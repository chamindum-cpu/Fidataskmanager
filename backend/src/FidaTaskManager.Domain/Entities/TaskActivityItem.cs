namespace FidaTaskManager.Domain.Entities;

public sealed class TaskActivityItem
{
    public long ActivityId { get; set; }
    public int? TaskId { get; set; }
    public int? SubTaskId { get; set; }
    public int UserId { get; set; }
    public string UserFullName { get; set; } = "System";
    public string ActionType { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
