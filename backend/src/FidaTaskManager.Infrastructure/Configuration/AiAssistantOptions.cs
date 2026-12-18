namespace FidaTaskManager.Infrastructure.Configuration;

public sealed class AiAssistantOptions
{
    public const string SectionName = "AiAssistant";

    public string ApiKey { get; set; } = string.Empty;
    public string Model { get; set; } = "gemini-2.5-flash";
}
