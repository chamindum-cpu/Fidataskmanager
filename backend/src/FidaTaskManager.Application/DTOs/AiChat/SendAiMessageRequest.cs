namespace FidaTaskManager.Application.DTOs.AiChat;

public sealed record SendAiMessageRequest(int? SessionId, int? CustomerId, string Message);
