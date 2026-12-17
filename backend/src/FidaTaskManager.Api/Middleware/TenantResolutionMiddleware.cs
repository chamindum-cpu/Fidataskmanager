using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Api.Middleware;

/// <summary>
/// Resolves x-client-code against SmartHRIS_CompanyDB.dbo.ClientDatabaseTaskManager
/// and strictly enforces JWT client_code binding to prevent cross-tenant spoofing.
/// </summary>
public sealed class TenantResolutionMiddleware
{
    private static readonly string[] BypassPrefixes =
    [
        "/swagger",
        "/api/v1/health",
        "/api/v1/tenant/branding",
        "/api/v1/tenant/list",
        "/api/v1/tenant"
    ];

    private readonly RequestDelegate _next;

    public TenantResolutionMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context, ITenantRepository tenantRepo, ITenantContext tenantContext)
    {
        var path = context.Request.Path.Value ?? string.Empty;

        // Allow public health/swagger & central tenant management routes without tenant DB binding
        if (path.StartsWith("/swagger", StringComparison.OrdinalIgnoreCase) ||
            path.Equals("/api/v1/health", StringComparison.OrdinalIgnoreCase) ||
            path.StartsWith("/api/v1/tenant", StringComparison.OrdinalIgnoreCase))
        {
            await _next(context);
            return;
        }

        var headerCode = context.Request.Headers["x-client-code"].FirstOrDefault()?.Trim();
        if (string.IsNullOrWhiteSpace(headerCode) && path.StartsWith("/hubs/", StringComparison.OrdinalIgnoreCase))
        {
            headerCode = context.Request.Query["clientCode"].FirstOrDefault()?.Trim();
        }

        if (string.IsNullOrWhiteSpace(headerCode))
        {
            throw new ValidationDomainException("Missing required 'x-client-code' header.");
        }

        // If authenticated, verify the signed JWT's client_code matches the header strictly
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var tokenClientCode = context.User.FindFirst("client_code")?.Value;
            if (!string.Equals(tokenClientCode, headerCode, StringComparison.OrdinalIgnoreCase))
            {
                throw new TenantIsolationException("Token client_code does not match x-client-code header.");
            }
        }

        var tenant = await tenantRepo.GetByClientCodeAsync(headerCode, context.RequestAborted);
        if (tenant is null || !tenant.IsActive)
        {
            throw new TenantIsolationException($"Invalid or inactive ClientCode '{headerCode}'.");
        }

        tenantContext.SetTenant(tenant);
        await _next(context);
    }
}
