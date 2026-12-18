namespace FidaTaskManager.Domain.Entities;

public sealed class EnrichedComment
{
    public int CommentId { get; set; }
    public int SubTaskId { get; set; }
    public int UserId { get; set; }
    public string AuthorName { get; set; } = string.Empty;
    public string BodyHtml { get; set; } = string.Empty;
    public string? AttachmentsJson { get; set; }
    public DateTime CreatedAt { get; set; }
    public int? ParentCommentId { get; set; }
    public string ReactionsJson { get; set; } = "{}";
}
