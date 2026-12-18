using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IAiChatRepository
{
    Task<IReadOnlyList<AiChatSession>> GetSessionsAsync(string clientCode, int userId, int? customerId, CancellationToken ct = default);
    Task<AiChatSession?> GetSessionByIdAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default);
    Task<int> CreateSessionAsync(string clientCode, int userId, int? customerId, string title, CancellationToken ct = default);
    Task<IReadOnlyList<AiChatMessage>> GetMessagesAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default);
    Task<AiChatMessage> AddMessageAsync(int sessionId, string role, string content, CancellationToken ct = default);
    Task DeleteSessionAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default);
}
