namespace FidaTaskManager.Domain.Entities;

public sealed class UserFavoriteItem
{
    public int FavoriteId { get; set; }
    public int UserId { get; set; }
    public string ItemType { get; set; } = "Project";
    public int? TaskId { get; set; }
    public string Label { get; set; } = string.Empty;
    public string? ViewQueryJson { get; set; }
    public DateTime CreatedAt { get; set; }
}
