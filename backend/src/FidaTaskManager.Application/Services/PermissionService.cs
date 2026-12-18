using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class PermissionService : IPermissionService
{
    private readonly IPermissionRepository _permissions;
    private readonly IAuditLogRepository _audit;

    public PermissionService(IPermissionRepository permissions, IAuditLogRepository audit)
    {
        _permissions = permissions;
        _audit = audit;
    }

    public Task<IReadOnlyList<string>> GetEffectivePermissionsAsync(int userId, CancellationToken ct = default) =>
        _permissions.GetEffectivePermissionsAsync(userId, ct);

    public async Task<bool> HasPermissionAsync(int userId, string permissionCode, CancellationToken ct = default)
    {
        var perms = await _permissions.GetEffectivePermissionsAsync(userId, ct);
        return perms.Contains(permissionCode, StringComparer.OrdinalIgnoreCase);
    }

    public Task<IReadOnlyList<PermissionItem>> GetCatalogAsync(CancellationToken ct = default) =>
        _permissions.GetAllPermissionsAsync(ct);

    public async Task<IReadOnlyList<RoleWithPermissionsDto>> GetRolesWithPermissionsAsync(CancellationToken ct = default)
    {
        var roles = await _permissions.GetAllRolesAsync(ct);
        var links = await _permissions.GetRolePermissionLinksAsync(ct);
        var byRole = links.GroupBy(x => x.RoleId).ToDictionary(g => g.Key, g => (IReadOnlyList<string>)g.Select(x => x.PermissionCode).ToList());

        return roles.Select(r => new RoleWithPermissionsDto(
            r.RoleId, r.RoleName, r.Description, r.IsSystem,
            byRole.TryGetValue(r.RoleId, out var list) ? list : [])).ToList();
    }

    public async Task UpdateRolePermissionsAsync(int roleId, IReadOnlyCollection<string> permissionCodes, int adminUserId, CancellationToken ct = default)
    {
        await _permissions.ReplaceRolePermissionsAsync(roleId, permissionCodes, ct);
        await _audit.WriteAsync(new AuditLog
        {
            UserId = adminUserId,
            Action = "UPDATE_ROLE_PERMISSIONS",
            EntityType = "Role",
            EntityId = roleId.ToString(),
            NewValuesJson = string.Join(',', permissionCodes)
        }, ct);
    }

    public async Task<UserRightsDto> GetUserRightsAsync(int userId, CancellationToken ct = default)
    {
        var effective = await _permissions.GetEffectivePermissionsAsync(userId, ct);
        var overrides = await _permissions.GetUserOverridesAsync(userId, ct);
        return new UserRightsDto(userId, effective, overrides);
    }

    public async Task SetUserOverrideAsync(int userId, SetUserOverrideRequest request, int adminUserId, CancellationToken ct = default)
    {
        var effect = request.Effect.Trim().ToUpperInvariant();
        if (effect is not ("ALLOW" or "DENY" or "INHERIT"))
            throw new ValidationDomainException("Effect must be ALLOW, DENY, or INHERIT.");

        await _permissions.UpsertUserOverrideAsync(userId, request.PermissionCode.Trim(), effect, adminUserId, ct);
        await _audit.WriteAsync(new AuditLog
        {
            UserId = adminUserId,
            Action = "SET_USER_PERMISSION_OVERRIDE",
            EntityType = "User",
            EntityId = userId.ToString(),
            NewValuesJson = $"{request.PermissionCode}={effect}"
        }, ct);
    }
}
