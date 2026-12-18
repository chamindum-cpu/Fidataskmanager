namespace FidaTaskManager.Application.DTOs;

public sealed record UserSummaryDto(int UserId, string Username, string FullName, string Email, string RoleName, string? AvatarUrl, string ThemePreference, bool IsActive = true);
