namespace FidaTaskManager.Application.DTOs;

public sealed record TenantBrandingDto(string ClientCode, string ClientName, string? CustomerLogo, string DefaultTheme);
