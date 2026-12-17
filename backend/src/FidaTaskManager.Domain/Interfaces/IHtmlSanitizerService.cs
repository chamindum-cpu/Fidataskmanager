namespace FidaTaskManager.Domain.Interfaces;

public interface IHtmlSanitizerService
{
    string Sanitize(string? rawHtml);
}
