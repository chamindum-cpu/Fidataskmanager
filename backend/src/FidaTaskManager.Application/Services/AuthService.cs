using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly IAuditLogRepository _audit;
    private readonly IPasswordHasher _passwordHasher;
    private readonly ITokenService _tokenService;
    private readonly ITenantContext _tenantContext;

    public AuthService(IUserRepository users, IAuditLogRepository audit, IPasswordHasher passwordHasher, ITokenService tokenService, ITenantContext tenantContext)
    {
        _users = users;
        _audit = audit;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
        _tenantContext = tenantContext;
    }

    public async Task<AuthResultDto> LoginAsync(LoginRequest request, string? ipAddress, string? userAgent, CancellationToken ct = default)
    {
        var utcNow = DateTime.UtcNow;
        var user = await _users.GetByUsernameOrEmailAsync(request.Username, ct);

        if (user is null)
        {
            await _audit.WriteAsync(new AuditLog { Action = "LOGIN_FAILED", EntityType = "User", EntityId = request.Username, IpAddress = ipAddress, UserAgent = userAgent }, ct);
            throw new UnauthorizedDomainException("Invalid username or password.");
        }

        if (!user.IsActive)
        {
            await _audit.WriteAsync(new AuditLog { UserId = user.UserId, Action = "LOGIN_BLOCKED_INACTIVE", EntityType = "User", EntityId = user.UserId.ToString(), IpAddress = ipAddress, UserAgent = userAgent }, ct);
            throw new UnauthorizedDomainException("Your account is inactive. Please contact an administrator.");
        }

        if (user.IsLockedOut(utcNow))
            throw new UnauthorizedDomainException($"Account is temporarily locked until {user.LockedUntil:HH:mm} UTC.");

        if (!_passwordHasher.Verify(request.Password, user.PasswordHash))
        {
            user.RecordFailedLogin(utcNow);
            await _users.UpdateLoginSecurityAsync(user, ct);
            await _audit.WriteAsync(new AuditLog { UserId = user.UserId, Action = "LOGIN_FAILED", EntityType = "User", EntityId = user.UserId.ToString(), IpAddress = ipAddress, UserAgent = userAgent }, ct);
            throw new UnauthorizedDomainException("Invalid username or password.");
        }

        if (user.FailedLoginAttempts > 0 || user.LockedUntil.HasValue)
        {
            user.ResetLoginFailures();
            await _users.UpdateLoginSecurityAsync(user, ct);
        }

        var result = await IssueTokenPairAsync(user, ipAddress, userAgent, ct);
        await _audit.WriteAsync(new AuditLog { UserId = user.UserId, Action = "LOGIN_SUCCESS", EntityType = "User", EntityId = user.UserId.ToString(), IpAddress = ipAddress, UserAgent = userAgent }, ct);
        return result;
    }

    public async Task<AuthResultDto> RefreshAsync(string rawRefreshToken, string? ipAddress, string? userAgent, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            throw new UnauthorizedDomainException("Refresh token is missing.");

        var hash = _tokenService.ComputeSha256(rawRefreshToken);
        var existing = await _users.GetRefreshTokenByHashAsync(hash, ct);

        if (existing is null || !existing.IsActive(DateTime.UtcNow))
        {
            if (existing is not null && existing.RevokedAt is not null)
                await _users.RevokeAllUserTokensAsync(existing.UserId, ct);
            throw new UnauthorizedDomainException("Session expired. Please sign in again.");
        }

        var user = await _users.GetByIdAsync(existing.UserId, ct) ?? throw new UnauthorizedDomainException("User account no longer exists.");
        if (!user.IsActive)
            throw new UnauthorizedDomainException("User account is inactive.");

        var nextPair = await IssueTokenPairAsync(user, ipAddress, userAgent, ct);
        await _users.RevokeRefreshTokenAsync(hash, _tokenService.ComputeSha256(nextPair.RefreshTokenRaw), ct);
        return nextPair;
    }

    public async Task LogoutAsync(string? rawRefreshToken, int userId, string? ipAddress, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(rawRefreshToken))
            await _users.RevokeRefreshTokenAsync(_tokenService.ComputeSha256(rawRefreshToken), null, ct);

        await _audit.WriteAsync(new AuditLog { UserId = userId, Action = "LOGOUT", EntityType = "User", EntityId = userId.ToString(), IpAddress = ipAddress }, ct);
    }

    public async Task ChangePasswordAsync(int userId, ChangePasswordRequest request, string? ipAddress, CancellationToken ct = default)
    {
        var user = await _users.GetByIdAsync(userId, ct) ?? throw new NotFoundException("User", userId);
        if (!_passwordHasher.Verify(request.CurrentPassword, user.PasswordHash))
            throw new ValidationDomainException("Current password is incorrect.");

        await _users.UpdatePasswordAsync(userId, _passwordHasher.Hash(request.NewPassword), ct);
        await _users.RevokeAllUserTokensAsync(userId, ct);
        await _audit.WriteAsync(new AuditLog { UserId = userId, Action = "PASSWORD_CHANGED", EntityType = "User", EntityId = userId.ToString(), IpAddress = ipAddress }, ct);
    }

    public Task UpdateThemeAsync(int userId, string theme, CancellationToken ct = default) =>
        _users.UpdateThemeAsync(userId, theme.Equals("dark", StringComparison.OrdinalIgnoreCase) ? "dark" : "light", ct);

    private async Task<AuthResultDto> IssueTokenPairAsync(User user, string? ipAddress, string? userAgent, CancellationToken ct)
    {
        var accessToken = _tokenService.GenerateAccessToken(user, _tenantContext.ClientCode, out var accessExp);
        var rawRefresh = _tokenService.GenerateRefreshTokenRaw();
        var refreshExp = DateTime.UtcNow.AddDays(7);

        await _users.SaveRefreshTokenAsync(new RefreshToken
        {
            UserId = user.UserId,
            TokenHash = _tokenService.ComputeSha256(rawRefresh),
            ExpiresAt = refreshExp,
            IpAddress = ipAddress,
            UserAgent = userAgent
        }, ct);

        return new AuthResultDto(accessToken, accessExp, rawRefresh, refreshExp, _tenantContext.ClientCode,
            new UserSummaryDto(user.UserId, user.Username, user.FullName, user.Email, user.RoleName, user.AvatarUrl, user.ThemePreference));
    }
}
