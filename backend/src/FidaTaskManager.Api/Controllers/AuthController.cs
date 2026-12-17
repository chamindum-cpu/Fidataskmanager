using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Application.Services;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace FidaTaskManager.Api.Controllers;

[Route("api/v1/auth")]
public sealed class AuthController : ApiControllerBase
{
    private const string RefreshCookieName = "fida_tm_refresh";
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService) => _authService = authService;

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request,
        [FromServices] IValidator<LoginRequest> validator,
        CancellationToken ct)
    {
        await ValidateAsync(validator, request, ct);
        var result = await _authService.LoginAsync(request, ClientIp, UserAgent, ct);
        SetRefreshCookie(result.RefreshTokenRaw, result.RefreshExpiresAtUtc);

        return Ok(new
        {
            accessToken = result.AccessToken,
            expiresAtUtc = result.ExpiresAtUtc,
            clientCode = result.ClientCode,
            user = result.User
        });
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Refresh(CancellationToken ct)
    {
        var rawToken = Request.Cookies[RefreshCookieName] ?? string.Empty;
        var result = await _authService.RefreshAsync(rawToken, ClientIp, UserAgent, ct);
        SetRefreshCookie(result.RefreshTokenRaw, result.RefreshExpiresAtUtc);

        return Ok(new
        {
            accessToken = result.AccessToken,
            expiresAtUtc = result.ExpiresAtUtc,
            clientCode = result.ClientCode,
            user = result.User
        });
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        var rawToken = Request.Cookies[RefreshCookieName];
        await _authService.LogoutAsync(rawToken, CurrentUserId, ClientIp, ct);
        Response.Cookies.Delete(RefreshCookieName);
        return Ok(new { message = "Signed out successfully." });
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequest request,
        [FromServices] IValidator<ChangePasswordRequest> validator,
        CancellationToken ct)
    {
        await ValidateAsync(validator, request, ct);
        await _authService.ChangePasswordAsync(CurrentUserId, request, ClientIp, ct);
        Response.Cookies.Delete(RefreshCookieName);
        return Ok(new { message = "Password updated. Please sign in again." });
    }

    [HttpPut("theme")]
    [Authorize]
    public async Task<IActionResult> UpdateTheme([FromBody] UpdateThemeRequest request, CancellationToken ct)
    {
        await _authService.UpdateThemeAsync(CurrentUserId, request.Theme, ct);
        return Ok(new { theme = request.Theme });
    }

    private void SetRefreshCookie(string rawToken, DateTime expiresAtUtc)
    {
        Response.Cookies.Append(RefreshCookieName, rawToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Expires = expiresAtUtc,
            Path = "/api/v1/auth"
        });
    }
}
