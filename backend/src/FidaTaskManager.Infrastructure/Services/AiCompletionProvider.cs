using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Services;

public sealed class AiCompletionProvider : IAiCompletionProvider
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(30) };
    private readonly AiAssistantOptions _options;

    public AiCompletionProvider(IOptions<AiAssistantOptions> options)
    {
        _options = options.Value;
    }

    public async Task<string> GenerateReplyAsync(
        string systemContext,
        IReadOnlyList<AiChatMessage> history,
        string userMessage,
        CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(_options.ApiKey))
        {
            var geminiReply = await TryCallGeminiAsync(systemContext, history, userMessage, ct);
            if (!string.IsNullOrWhiteSpace(geminiReply))
                return geminiReply;
        }

        return BuildWorkspaceFallbackReply(systemContext, userMessage);
    }

    private async Task<string?> TryCallGeminiAsync(
        string systemContext,
        IReadOnlyList<AiChatMessage> history,
        string userMessage,
        CancellationToken ct)
    {
        try
        {
            var model = string.IsNullOrWhiteSpace(_options.Model) ? "gemini-2.5-flash" : _options.Model;
            var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={_options.ApiKey}";

            var contents = new List<object>();
            foreach (var msg in history.TakeLast(12))
            {
                contents.Add(new
                {
                    role = msg.Role == "assistant" ? "model" : "user",
                    parts = new[] { new { text = msg.Content } }
                });
            }
            contents.Add(new
            {
                role = "user",
                parts = new[] { new { text = userMessage } }
            });

            var payload = new
            {
                system_instruction = new
                {
                    parts = new[]
                    {
                        new
                        {
                            text = "You are FIDA Task Manager AI Assistant. Answer concisely and accurately using ONLY the live customer & project workspace context provided below.\n\n" + systemContext
                        }
                    }
                },
                contents
            };

            using var resp = await Http.PostAsJsonAsync(url, payload, ct);
            if (!resp.IsSuccessStatusCode) return null;

            using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
            var text = doc.RootElement
                .GetProperty("candidates")[0]
                .GetProperty("content")
                .GetProperty("parts")[0]
                .GetProperty("text")
                .GetString();

            return text;
        }
        catch
        {
            return null;
        }
    }

    private static string BuildWorkspaceFallbackReply(string systemContext, string userMessage)
    {
        var lines = systemContext.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var scopeLine = lines.FirstOrDefault(l => l.StartsWith("Customer Scope:")) ?? "Customer Scope: All Customers";
        var totalLine = lines.FirstOrDefault(l => l.StartsWith("Total Visible Projects:")) ?? "";
        var statusLine = lines.FirstOrDefault(l => l.StartsWith("To Do:")) ?? "";
        var highLine = lines.FirstOrDefault(l => l.StartsWith("High Priority:")) ?? "";
        var overdueLine = lines.FirstOrDefault(l => l.StartsWith("Overdue Active Projects:")) ?? "";
        var projectLines = lines.Where(l => l.StartsWith("- #")).ToList();

        var q = userMessage.ToLowerInvariant();
        var sb = new StringBuilder();
        sb.AppendLine($"**{scopeLine.Replace("Customer Scope: ", "")}**");

        if (q.Contains("overdue") || q.Contains("late") || q.Contains("delay"))
        {
            var today = DateTime.UtcNow.Date;
            var overdueItems = projectLines.Where(l =>
            {
                var dueIdx = l.LastIndexOf("Due: ", StringComparison.Ordinal);
                if (dueIdx < 0) return false;
                var dateStr = l[(dueIdx + 5)..].Trim();
                return DateTime.TryParse(dateStr, out var d) && d.Date < today && !l.Contains("| Status: Done", StringComparison.OrdinalIgnoreCase);
            }).ToList();

            sb.AppendLine($"- {overdueLine}");
            if (overdueItems.Count == 0)
                sb.AppendLine("- Great news: there are no overdue active projects in this scope.");
            else
            {
                sb.AppendLine("\n**Overdue Projects:**");
                foreach (var item in overdueItems.Take(10)) sb.AppendLine(item);
            }
            return sb.ToString();
        }

        if (q.Contains("high") || q.Contains("urgent") || q.Contains("priority"))
        {
            var highItems = projectLines.Where(l => l.Contains("Priority: High", StringComparison.OrdinalIgnoreCase)).ToList();
            sb.AppendLine($"- {highLine}");
            if (highItems.Count == 0)
                sb.AppendLine("- No High Priority projects found in this scope.");
            else
            {
                sb.AppendLine("\n**High Priority Projects:**");
                foreach (var item in highItems.Take(10)) sb.AppendLine(item);
            }
            return sb.ToString();
        }

        if (q.Contains("todo") || q.Contains("to do") || q.Contains("progress") || q.Contains("done") || q.Contains("summary") || q.Contains("status") || q.Contains("project"))
        {
            sb.AppendLine($"- {totalLine}");
            sb.AppendLine($"- {statusLine}");
            sb.AppendLine($"- {highLine}");
            sb.AppendLine($"- {overdueLine}");
            if (projectLines.Count > 0)
            {
                sb.AppendLine("\n**Recent Projects:**");
                foreach (var item in projectLines.Take(8)) sb.AppendLine(item);
            }
            return sb.ToString();
        }

        sb.AppendLine($"Here is the current workspace snapshot ({totalLine}, {statusLine}, {overdueLine}).");
        sb.AppendLine("You can ask me about **overdue projects**, **high priority tasks**, **status summary**, or select a specific **Customer** on the left to scope both the insights and saved chat history.");
        return sb.ToString();
    }
}
