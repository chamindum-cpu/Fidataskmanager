namespace FidaTaskManager.Domain.Interfaces;

public interface IFileStorageService
{
    Task<string> UploadAsync(string clientCode, string storedName, Stream content, string contentType, CancellationToken ct = default);
    Task<Stream?> DownloadAsync(string clientCode, string storedName, CancellationToken ct = default);
    Task DeleteAsync(string clientCode, string storedName, CancellationToken ct = default);
}
