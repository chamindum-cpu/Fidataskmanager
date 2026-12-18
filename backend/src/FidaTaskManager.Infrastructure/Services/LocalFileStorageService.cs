using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Services;

public sealed class LocalFileStorageService : IFileStorageService
{
    private readonly UploadOptions _options;

    public LocalFileStorageService(IOptions<UploadOptions> options) => _options = options.Value;

    public async Task<string> UploadAsync(string clientCode, string storedName, Stream content, string contentType, CancellationToken ct = default)
    {
        var tenantDir = Path.GetFullPath(Path.Combine(_options.RootPath, clientCode));
        Directory.CreateDirectory(tenantDir);
        var fullPath = Path.Combine(tenantDir, storedName);
        await using var fs = File.Create(fullPath);
        await content.CopyToAsync(fs, ct);
        return storedName;
    }

    public Task<Stream?> DownloadAsync(string clientCode, string storedName, CancellationToken ct = default)
    {
        var tenantDir = Path.GetFullPath(Path.Combine(_options.RootPath, clientCode));
        var fullPath = Path.GetFullPath(Path.Combine(tenantDir, storedName));
        if (!fullPath.StartsWith(tenantDir, StringComparison.OrdinalIgnoreCase) || !File.Exists(fullPath))
            return Task.FromResult<Stream?>(null);

        Stream stream = File.OpenRead(fullPath);
        return Task.FromResult<Stream?>(stream);
    }

    public Task DeleteAsync(string clientCode, string storedName, CancellationToken ct = default)
    {
        var tenantDir = Path.GetFullPath(Path.Combine(_options.RootPath, clientCode));
        var fullPath = Path.GetFullPath(Path.Combine(tenantDir, storedName));
        if (fullPath.StartsWith(tenantDir, StringComparison.OrdinalIgnoreCase) && File.Exists(fullPath))
            File.Delete(fullPath);
        return Task.CompletedTask;
    }
}
