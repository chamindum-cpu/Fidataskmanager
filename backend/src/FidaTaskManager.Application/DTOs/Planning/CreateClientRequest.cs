namespace FidaTaskManager.Application.DTOs;

public sealed record CreateClientRequest(string ClientName, string? ClientCode, string? Email, string? Phone, string? Address);
