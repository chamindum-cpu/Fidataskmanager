namespace FidaTaskManager.Infrastructure.Configuration;

public sealed class UploadOptions
{
    public const string SectionName = "Uploads";

    public string RootPath { get; set; } = "uploads";
    public long MaxFileSizeBytes { get; set; } = 10 * 1024 * 1024;
    public long MaxAvatarSizeBytes { get; set; } = 2 * 1024 * 1024;
    public string[] AllowedExtensions { get; set; } =
        [".pdf", ".png", ".jpg", ".jpeg", ".webp", ".xlsx", ".docx"];
}
