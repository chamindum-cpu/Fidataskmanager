namespace FidaTaskManager.Domain.Entities;

public sealed class TaskWatcher
{
    public int WatcherId { get; set; }
    public int SubTaskId { get; set; }
    public int UserId { get; set; }
    public string UserFullName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
