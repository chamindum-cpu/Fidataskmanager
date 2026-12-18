namespace FidaTaskManager.Domain.Entities;

public sealed class AiChatSession
{
    public int SessionId { get; set; }
    public string ClientCode { get; set; } = string.Empty;
    public int UserId { get; set; }
    public int? CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
