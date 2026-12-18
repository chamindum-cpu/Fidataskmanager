namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record BulkSubTaskActionRequest(
    IReadOnlyCollection<int> SubTaskIds,
    string Action,
    int? IntValue = null,
    DateTime? DateValue = null);
