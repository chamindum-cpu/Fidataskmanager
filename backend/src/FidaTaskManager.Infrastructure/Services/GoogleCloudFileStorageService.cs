using System.Net;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using Google;
using Google.Apis.Auth.OAuth2;
using Google.Cloud.Storage.V1;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Services;

public sealed class GoogleCloudFileStorageService : IFileStorageService
{
    private readonly GoogleCloudStorageOptions _options;
    private readonly Lazy<StorageClient> _client;

    public GoogleCloudFileStorageService(IOptions<GoogleCloudStorageOptions> options)
    {
        _options = options.Value;
        _client = new Lazy<StorageClient>(() =>
        {
            if (!string.IsNullOrWhiteSpace(_options.CredentialsPath))
            {
                var credential = CredentialFactory.FromFile<ServiceAccountCredential>(_options.CredentialsPath).ToGoogleCredential();
                return StorageClient.Create(credential);
            }
            return StorageClient.Create();
        });
    }

    public async Task<string> UploadAsync(string clientCode, string storedName, Stream content, string contentType, CancellationToken ct = default)
    {
        var objectName = BuildObjectName(clientCode, storedName);
        await _client.Value.UploadObjectAsync(_options.BucketName, objectName, contentType, content, cancellationToken: ct);
        return objectName;
    }

    public async Task<Stream?> DownloadAsync(string clientCode, string storedName, CancellationToken ct = default)
    {
        var objectName = BuildObjectName(clientCode, storedName);
        var ms = new MemoryStream();
        try
        {
            await _client.Value.DownloadObjectAsync(_options.BucketName, objectName, ms, cancellationToken: ct);
            ms.Position = 0;
            return ms;
        }
        catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.NotFound)
        {
            await ms.DisposeAsync();
            return null;
        }
    }

    public async Task DeleteAsync(string clientCode, string storedName, CancellationToken ct = default)
    {
        var objectName = BuildObjectName(clientCode, storedName);
        try
        {
            await _client.Value.DeleteObjectAsync(_options.BucketName, objectName, cancellationToken: ct);
        }
        catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.NotFound)
        {
            // Object already deleted from bucket
        }
    }

    private string BuildObjectName(string clientCode, string storedName)
    {
        var cleanClient = string.IsNullOrWhiteSpace(clientCode) ? "default" : clientCode.Trim('/');
        var cleanPrefix = (_options.ObjectPrefix ?? string.Empty).Trim('/');
        return string.IsNullOrEmpty(cleanPrefix)
            ? $"{cleanClient}/{storedName}"
            : $"{cleanPrefix}/{cleanClient}/{storedName}";
    }
}
