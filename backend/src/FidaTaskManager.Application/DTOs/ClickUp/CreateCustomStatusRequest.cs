namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record CreateCustomStatusRequest(
    int? TaskId,
    string StatusName,
    string ColorHex = "#18A5DD",
    int MappedStatusId = 1,
    int SortOrder = 0);
