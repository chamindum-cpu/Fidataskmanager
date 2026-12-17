using System.Text.RegularExpressions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Infrastructure.Security;

public sealed partial class HtmlSanitizerService : IHtmlSanitizerService
{
    [GeneratedRegex(@"<\s*(script|iframe|object|embed|style|link|meta)[^>]*>.*?<\s*/\s*\1\s*>", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex DangerousBlockTagsRegex();

    [GeneratedRegex(@"<\s*(script|iframe|object|embed|style|link|meta)[^>]*\/?>", RegexOptions.IgnoreCase)]
    private static partial Regex DangerousSelfClosingTagsRegex();

    [GeneratedRegex(@"\s+on\w+\s*=\s*(?:""[^""]*""|'[^']*'|[^\s>]+)", RegexOptions.IgnoreCase)]
    private static partial Regex EventHandlersRegex();

    [GeneratedRegex(@"(href|src)\s*=\s*([""']?)\s*(javascript|vbscript):", RegexOptions.IgnoreCase)]
    private static partial Regex DangerousUriRegex();

    public string Sanitize(string? rawHtml)
    {
        if (string.IsNullOrWhiteSpace(rawHtml))
            return string.Empty;

        var clean = DangerousBlockTagsRegex().Replace(rawHtml, string.Empty);
        clean = DangerousSelfClosingTagsRegex().Replace(clean, string.Empty);
        clean = EventHandlersRegex().Replace(clean, string.Empty);
        clean = DangerousUriRegex().Replace(clean, "$1=$2#blocked:");
        return clean.Trim();
    }
}
