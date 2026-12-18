using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Application.Services;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/admin")]
public sealed class AdminController : ApiControllerBase
{
    private readonly IAdminService _admin;
    public AdminController(IAdminService admin) => _admin = admin;

    [HttpGet("task-matrix")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> GetTaskMatrix(
        [FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate,
        [FromQuery] int? taskMasterId, [FromQuery] int? statusId, [FromQuery] int? clientId, CancellationToken ct) =>
        Ok(await _admin.GetTaskMatrixAsync(startDate, endDate, taskMasterId, statusId, clientId, ct));

    [HttpGet("users")]
    [Authorize]
    public async Task<IActionResult> GetUsers(CancellationToken ct) => Ok(await _admin.GetUsersAsync(ct));

    [HttpPost("users")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserRequest request, [FromServices] IValidator<CreateUserRequest> validator, CancellationToken ct)
    {
        await ValidateAsync(validator, request, ct);
        return Ok(new { userId = await _admin.CreateUserAsync(request, CurrentUserId, ct) });
    }

    [HttpPut("users/{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserRequest request, CancellationToken ct)
    {
        await _admin.UpdateUserAsync(id, request, CurrentUserId, ct);
        return NoContent();
    }

    [HttpPatch("users/{id:int}/status")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> SetUserStatus(int id, [FromBody] SetUserStatusRequest request, CancellationToken ct)
    {
        await _admin.SetUserActiveAsync(id, request.IsActive, CurrentUserId, ct);
        return NoContent();
    }

    [HttpGet("audit-logs")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> GetAuditLogs([FromQuery] int take = 100, CancellationToken ct = default) =>
        Ok(await _admin.GetAuditLogsAsync(take, ct));
}
