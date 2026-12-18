using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class AiChatRepository : TenantRepositoryBase, IAiChatRepository
{
    public AiChatRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<AiChatSession>> GetSessionsAsync(string clientCode, int userId, int? customerId, CancellationToken ct = default) =>
        QuerySpAsync<AiChatSession>("pm.usp_AiChat_GetSessions", new
        {
            ClientCode = clientCode,
            UserId = userId,
            CustomerId = customerId
        }, ct);

    public Task<AiChatSession?> GetSessionByIdAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<AiChatSession>("pm.usp_AiChat_GetSessionById", new
        {
            SessionId = sessionId,
            ClientCode = clientCode,
            UserId = userId
        }, ct);

    public Task<int> CreateSessionAsync(string clientCode, int userId, int? customerId, string title, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("pm.usp_AiChat_CreateSession", new
        {
            ClientCode = clientCode,
            UserId = userId,
            CustomerId = customerId,
            Title = title
        }, ct);

    public Task<IReadOnlyList<AiChatMessage>> GetMessagesAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default) =>
        QuerySpAsync<AiChatMessage>("pm.usp_AiChat_GetMessages", new
        {
            SessionId = sessionId,
            ClientCode = clientCode,
            UserId = userId
        }, ct);

    public async Task<AiChatMessage> AddMessageAsync(int sessionId, string role, string content, CancellationToken ct = default) =>
        await QuerySingleOrDefaultSpAsync<AiChatMessage>("pm.usp_AiChat_AddMessage", new
        {
            SessionId = sessionId,
            Role = role,
            Content = content
        }, ct) ?? new AiChatMessage { SessionId = sessionId, Role = role, Content = content, CreatedAt = DateTime.UtcNow };

    public Task DeleteSessionAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_AiChat_DeleteSession", new
        {
            SessionId = sessionId,
            ClientCode = clientCode,
            UserId = userId
        }, ct);
}
