using System.Text;
using FidaTaskManager.Application.DTOs.AiChat;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class AiChatService : IAiChatService
{
    private readonly IAiChatRepository _chat;
    private readonly IProjectRepository _projects;
    private readonly IClientRepository _clients;
    private readonly IAiCompletionProvider _ai;

    public AiChatService(
        IAiChatRepository chat,
        IProjectRepository projects,
        IClientRepository clients,
        IAiCompletionProvider ai)
    {
        _chat = chat;
        _projects = projects;
        _clients = clients;
        _ai = ai;
    }

    public Task<IReadOnlyList<AiChatSession>> GetSessionsAsync(string clientCode, int userId, int? customerId, CancellationToken ct = default) =>
        _chat.GetSessionsAsync(clientCode, userId, customerId, ct);

    public async Task<IReadOnlyList<AiChatMessage>> GetMessagesAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default)
    {
        _ = await _chat.GetSessionByIdAsync(sessionId, clientCode, userId, ct)
            ?? throw new NotFoundException("AiChatSession", sessionId);
        return await _chat.GetMessagesAsync(sessionId, clientCode, userId, ct);
    }

    public async Task<SendAiMessageResponse> SendMessageAsync(
        SendAiMessageRequest request,
        string clientCode,
        int userId,
        string userRole,
        CancellationToken ct = default)
    {
        var prompt = (request.Message ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(prompt))
            throw new ValidationDomainException("Message cannot be empty.");

        AiChatSession? session = null;
        int sessionId;
        int? customerId = request.CustomerId;
        string sessionTitle;

        if (request.SessionId.HasValue && request.SessionId.Value > 0)
        {
            session = await _chat.GetSessionByIdAsync(request.SessionId.Value, clientCode, userId, ct)
                ?? throw new NotFoundException("AiChatSession", request.SessionId.Value);
            sessionId = session.SessionId;
            customerId ??= session.CustomerId;
            sessionTitle = session.Title;
        }
        else
        {
            sessionTitle = prompt.Length > 60 ? prompt[..57] + "..." : prompt;
            sessionId = await _chat.CreateSessionAsync(clientCode, userId, customerId, sessionTitle, ct);
        }

        var priorMessages = await _chat.GetMessagesAsync(sessionId, clientCode, userId, ct);
        var userMsg = await _chat.AddMessageAsync(sessionId, "user", prompt, ct);

        var systemContext = await BuildCustomerContextAsync(clientCode, customerId, userId, userRole, ct);
        var replyText = await _ai.GenerateReplyAsync(systemContext, priorMessages, prompt, ct);

        var assistantMsg = await _chat.AddMessageAsync(sessionId, "assistant", replyText, ct);
        return new SendAiMessageResponse(sessionId, sessionTitle, customerId, userMsg, assistantMsg);
    }

    public Task DeleteSessionAsync(int sessionId, string clientCode, int userId, CancellationToken ct = default) =>
        _chat.DeleteSessionAsync(sessionId, clientCode, userId, ct);

    private async Task<string> BuildCustomerContextAsync(
        string clientCode,
        int? customerId,
        int userId,
        string userRole,
        CancellationToken ct)
    {
        var projects = await _projects.GetAllAsync(customerId, null, null, null, false, userId, userRole, ct);
        var clients = await _clients.GetAllAsync(ct);
        var customerName = customerId.HasValue
            ? clients.FirstOrDefault(c => c.ClientId == customerId.Value)?.ClientName ?? $"Customer #{customerId.Value}"
            : "All Customers";

        var sb = new StringBuilder();
        sb.AppendLine($"Tenant: {clientCode}");
        sb.AppendLine($"Customer Scope: {customerName}");
        sb.AppendLine($"Total Visible Projects: {projects.Count}");
        sb.AppendLine($"To Do: {projects.Count(p => p.StatusId == 1)}, In Progress: {projects.Count(p => p.StatusId == 2)}, Done: {projects.Count(p => p.StatusId == 3)}");
        sb.AppendLine($"High Priority: {projects.Count(p => (p.PriorityName ?? "").Contains("High", StringComparison.OrdinalIgnoreCase))}");

        var overdue = projects.Where(p => p.StatusId != 3 && p.EndDate.Date < DateTime.UtcNow.Date).ToList();
        sb.AppendLine($"Overdue Active Projects: {overdue.Count}");
        sb.AppendLine("Projects:");
        foreach (var p in projects.Take(40))
        {
            sb.AppendLine($"- #{p.TaskId} | {p.TaskName} | Customer: {p.ClientName ?? "N/A"} | Status: {p.StatusName ?? "To Do"} | Priority: {p.PriorityName ?? "Medium"} | Master: {p.TaskMasterName ?? "N/A"} | Due: {p.EndDate:yyyy-MM-dd}");
        }

        return sb.ToString();
    }
}
