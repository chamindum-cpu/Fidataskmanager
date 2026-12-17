using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class TaskComment : BaseEntity
{
    public int CommentId { get => Id; set => Id = value; }
    public int? TaskId { get; set; }
    public int? SubTaskId { get; set; }
    public int UserId { get; set; }
    public string? AuthorName { get; set; }
    public string BodyHtml { get; set; } = string.Empty;
    public bool IsClientComment { get; set; }
    public string? AttachmentsJson { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
