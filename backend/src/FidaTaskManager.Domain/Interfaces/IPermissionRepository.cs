using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IPermissionRepository
{
    Task<IReadOnlyList<string>> GetEffectivePermissionsAsync(int userId, CancellationToken ct = default);
    Task<IReadOnlyList<PermissionItem>> GetAllPermissionsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<RoleDefinition>> GetAllRolesAsync(CancellationToken ct = default);
    Task<IReadOnlyList<(int RoleId, string PermissionCode)>> GetRolePermissionLinksAsync(CancellationToken ct = default);
    Task ReplaceRolePermissionsAsync(int roleId, IReadOnlyCollection<string> permissionCodes, CancellationToken ct = default);
    Task<IReadOnlyList<UserPermissionOverride>> GetUserOverridesAsync(int userId, CancellationToken ct = default);
    Task UpsertUserOverrideAsync(int userId, string permissionCode, string effect, int updatedBy, CancellationToken ct = default);
}
