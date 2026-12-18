using FidaTaskManager.Api.Security;
using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/rights")]
public sealed class RightsController : ApiControllerBase
{
    private readonly IPermissionService _permissions;

    public RightsController(IPermissionService permissions) => _permissions = permissions;

    [HttpGet("me")]
    public async Task<IActionResult> GetMyPermissions(CancellationToken ct) =>
        Ok(await _permissions.GetEffectivePermissionsAsync(CurrentUserId, ct));

    [HttpGet("catalog")]
    public async Task<IActionResult> GetCatalog(CancellationToken ct) =>
        Ok(await _permissions.GetCatalogAsync(ct));

    [HttpGet("roles")]
    [RequirePermission("admin.rights_manage")]
    public async Task<IActionResult> GetRoles(CancellationToken ct) =>
        Ok(await _permissions.GetRolesWithPermissionsAsync(ct));

    [HttpPut("roles/{roleId:int}")]
    [RequirePermission("admin.rights_manage")]
    public async Task<IActionResult> UpdateRolePermissions(
        int roleId,
        [FromBody] UpdateRolePermissionsRequest request,
        CancellationToken ct)
    {
        await _permissions.UpdateRolePermissionsAsync(roleId, request.PermissionCodes, CurrentUserId, ct);
        return NoContent();
    }

    [HttpGet("users/{userId:int}")]
    [RequirePermission("admin.rights_manage")]
    public async Task<IActionResult> GetUserRights(int userId, CancellationToken ct) =>
        Ok(await _permissions.GetUserRightsAsync(userId, ct));

    [HttpPut("users/{userId:int}")]
    [RequirePermission("admin.rights_manage")]
    public async Task<IActionResult> SetUserOverride(
        int userId,
        [FromBody] SetUserOverrideRequest request,
        CancellationToken ct)
    {
        await _permissions.SetUserOverrideAsync(userId, request, CurrentUserId, ct);
        return NoContent();
    }
}
