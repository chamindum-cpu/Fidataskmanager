namespace FidaTaskManager.Application.DTOs;

public sealed record CreateCommentRequest(int? TaskId, int? SubTaskId, string BodyHtml, bool IsClientComment, string? AttachmentsJson);
