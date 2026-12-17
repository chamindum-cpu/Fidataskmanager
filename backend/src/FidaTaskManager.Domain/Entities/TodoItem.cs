using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class TodoItem : AuditableEntity
{
    public int TodoId { get => Id; set => Id = value; }
    public int UserId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "Pending";
    public DateTime? DueDate { get; set; }
}
