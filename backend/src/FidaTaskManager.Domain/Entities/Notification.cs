using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class Notification : BaseEntity
{
    public int NotificationId { get => Id; set => Id = value; }
    public int UserId { get; set; }
    public string Type { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? LinkUrl { get; set; }
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
