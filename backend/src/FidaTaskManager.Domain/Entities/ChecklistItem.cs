namespace FidaTaskManager.Domain.Entities;

public sealed class ChecklistItem
{
    public int ChecklistItemId { get; set; }
    public int SubTaskId { get; set; }
    public string Title { get; set; } = string.Empty;
    public bool IsChecked { get; set; }
    public int SortOrder { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
}
