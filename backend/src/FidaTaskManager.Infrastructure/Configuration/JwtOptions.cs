using System.ComponentModel.DataAnnotations;

namespace FidaTaskManager.Infrastructure.Configuration;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required, MinLength(32)] public string SecretKey { get; set; } = string.Empty;
    [Required] public string Issuer { get; set; } = "FidaTaskManager.Api";
    [Required] public string Audience { get; set; } = "FidaTaskManager.Web";
    [Range(5, 120)] public int AccessTokenMinutes { get; set; } = 15;
    [Range(1, 30)] public int RefreshTokenDays { get; set; } = 7;
}
