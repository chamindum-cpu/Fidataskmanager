using System.Text.Json;
using FidaTaskManager.Domain.Exceptions;

namespace FidaTaskManager.Api.Middleware;

public sealed class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;
    private readonly IHostEnvironment _env;

    public GlobalExceptionMiddleware(
        RequestDelegate next,
        ILogger<GlobalExceptionMiddleware> logger,
        IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (DomainException ex)
        {
            _logger.LogWarning("Domain error [{Code}]: {Message}", ex.ErrorCode, ex.Message);
            context.Response.StatusCode = ex.StatusCode;
            context.Response.ContentType = "application/json";

            object payload = ex is ValidationDomainException vex
                ? new { error = vex.ErrorCode, message = vex.Message, errors = vex.Errors }
                : new { error = ex.ErrorCode, message = ex.Message };

            await context.Response.WriteAsync(JsonSerializer.Serialize(payload));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled server exception on {Method} {Path}", context.Request.Method, context.Request.Path);
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/json";

            var message = _env.IsDevelopment()
                ? ex.Message
                : "An unexpected internal error occurred.";

            await context.Response.WriteAsync(JsonSerializer.Serialize(new
            {
                error = "INTERNAL_SERVER_ERROR",
                message
            }));
        }
    }
}
