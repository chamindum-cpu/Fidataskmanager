using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IAiCompletionProvider
{
    Task<string> GenerateReplyAsync(
        string systemContext,
        IReadOnlyList<AiChatMessage> history,
        string userMessage,
        CancellationToken ct = default);
}
