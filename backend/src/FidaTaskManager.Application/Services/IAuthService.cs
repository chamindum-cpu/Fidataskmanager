using FidaTaskManager.Application.DTOs;

namespace FidaTaskManager.Application.Services;

public interface IAuthService
{
    Task<AuthResultDto> LoginAsync(LoginRequest request, string? ipAddress, string? userAgent, CancellationToken ct = default);
    Task<AuthResultDto> RefreshAsync(string rawRefreshToken, string? ipAddress, string? userAgent, CancellationToken ct = default);
    Task LogoutAsync(string? rawRefreshToken, int userId, string? ipAddress, CancellationToken ct = default);
    Task ChangePasswordAsync(int userId, ChangePasswordRequest request, string? ipAddress, CancellationToken ct = default);
    Task UpdateThemeAsync(int userId, string theme, CancellationToken ct = default);
}
