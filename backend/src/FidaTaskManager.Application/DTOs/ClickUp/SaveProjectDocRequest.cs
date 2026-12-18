namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record SaveProjectDocRequest(
    int? DocId,
    int? TaskId,
    string Title,
    string ContentHtml);
