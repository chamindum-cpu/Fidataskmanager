using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.DTOs.AiChat;

public sealed record SendAiMessageResponse(
    int SessionId,
    string SessionTitle,
    int? CustomerId,
    AiChatMessage UserMessage,
    AiChatMessage AssistantMessage);
