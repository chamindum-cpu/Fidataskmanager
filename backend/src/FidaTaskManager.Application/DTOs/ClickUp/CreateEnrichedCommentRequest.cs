namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record CreateEnrichedCommentRequest(
    int SubTaskId,
    string BodyHtml,
    int? ParentCommentId = null,
    string? AttachmentsJson = null);
