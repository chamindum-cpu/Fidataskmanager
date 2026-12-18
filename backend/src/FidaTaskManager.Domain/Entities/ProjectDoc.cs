namespace FidaTaskManager.Domain.Entities;

public sealed class ProjectDoc
{
    public int DocId { get; set; }
    public int? TaskId { get; set; }
    public string? TaskName { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ContentHtml { get; set; } = string.Empty;
    public int UpdatedBy { get; set; }
    public string? UpdatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
