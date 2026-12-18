namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record AddFavoriteRequest(
    string ItemType,
    int? TaskId,
    string Label,
    string? ViewQueryJson = null);
