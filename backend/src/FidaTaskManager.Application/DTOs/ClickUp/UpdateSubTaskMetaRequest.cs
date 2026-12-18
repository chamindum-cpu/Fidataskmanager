namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record UpdateSubTaskMetaRequest(
    decimal EstimatedHours,
    int SprintPoints,
    string? SprintName,
    string RecurrencePattern = "NONE",
    int? CustomStatusId = null);
