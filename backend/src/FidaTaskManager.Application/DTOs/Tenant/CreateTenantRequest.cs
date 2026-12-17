namespace FidaTaskManager.Application.DTOs;

public sealed record CreateTenantRequest(string ClientCode, string ClientName, string DatabaseName, string? CustomerLogo, string DefaultTheme = "light", int? MaxUsers = null);
