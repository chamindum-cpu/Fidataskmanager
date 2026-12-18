using FidaTaskManager.Application.DTOs.AiChat;
using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface IAiChatService
{
    Task<IReadOnlyList<AiChatSession>> GetSessionsAsync(string clientCode, int userId, int? customerId, CancellationToken ct = default);
    Task<IReadOnlyList<AiChatMessage>> GetMessagesAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default);
    Task<SendAiMessageResponse> SendMessageAsync(SendAiMessageRequest request, string clientCode, int userId, string userRole, CancellationToken ct = default);
    Task DeleteSessionAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default);
}
