using System.ComponentModel.DataAnnotations;

namespace FidaTaskManager.Infrastructure.Configuration;

public sealed class DatabaseOptions
{
    public const string SectionName = "Database";

    [Required] public string Server { get; set; } = string.Empty;
    [Range(1, 65535)] public int Port { get; set; } = 35566;
    [Required] public string UserId { get; set; } = string.Empty;
    [Required] public string Password { get; set; } = string.Empty;
    [Required] public string CentralDatabase { get; set; } = "SmartHRIS_CompanyDB";
    public bool Encrypt { get; set; } = false;
    public bool TrustServerCertificate { get; set; } = true;
    public int CommandTimeoutSeconds { get; set; } = 60;
    public int MaxPoolSize { get; set; } = 100;
}
