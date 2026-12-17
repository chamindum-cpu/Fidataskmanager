namespace FidaTaskManager.Application.DTOs;

public sealed record AuthResultDto(string AccessToken, DateTime ExpiresAtUtc, string RefreshTokenRaw, DateTime RefreshExpiresAtUtc, string ClientCode, UserSummaryDto User);
