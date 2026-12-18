namespace FidaTaskManager.Infrastructure.Configuration;

public sealed class GoogleCloudStorageOptions
{
    public const string SectionName = "GoogleCloudStorage";

    public string BucketName { get; set; } = string.Empty;
    public string CredentialsPath { get; set; } = string.Empty;
    public string ObjectPrefix { get; set; } = "taskmanager";
}
