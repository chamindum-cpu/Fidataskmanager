namespace FidaTaskManager.Domain.Entities;

public sealed class AiChatMessage
{
    public int MessageId { get; set; }
    public int SessionId { get; set; }
    public string Role { get; set; } = "user";
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
