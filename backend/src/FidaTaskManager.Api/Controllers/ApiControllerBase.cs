using System.Security.Claims;
using FidaTaskManager.Domain.Exceptions;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

/// <summary>
/// OOP Base Controller providing authenticated user identity, role checks, and FluentValidation helpers.
/// </summary>
[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected int CurrentUserId
    {
        get
        {
            var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(raw, out var id)
                ? id
                : throw new UnauthorizedDomainException("User identity claim is missing.");
        }
    }

    protected string CurrentUserRole => User.FindFirstValue(ClaimTypes.Role) ?? "Staff";
    protected bool IsAdmin => CurrentUserRole is "SuperAdmin" or "Admin";
    protected string? ClientIp => HttpContext.Connection.RemoteIpAddress?.ToString();
    protected string? UserAgent => Request.Headers.UserAgent.ToString();

    protected static async Task ValidateAsync<T>(IValidator<T> validator, T instance, CancellationToken ct)
    {
        var result = await validator.ValidateAsync(instance, ct);
        if (!result.IsValid)
        {
            var dict = result.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
            throw new ValidationDomainException("One or more validation errors occurred.", dict);
        }
    }
}
