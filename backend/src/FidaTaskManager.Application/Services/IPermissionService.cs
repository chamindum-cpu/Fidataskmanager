using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface IPermissionService
{
    Task<IReadOnlyList<string>> GetEffectivePermissionsAsync(int userId, CancellationToken ct = default);
    Task<bool> HasPermissionAsync(int userId, string permissionCode, CancellationToken ct = default);
    Task<IReadOnlyList<PermissionItem>> GetCatalogAsync(CancellationToken ct = default);
    Task<IReadOnlyList<RoleWithPermissionsDto>> GetRolesWithPermissionsAsync(CancellationToken ct = default);
    Task UpdateRolePermissionsAsync(int roleId, IReadOnlyCollection<string> permissionCodes, int adminUserId, CancellationToken ct = default);
    Task<UserRightsDto> GetUserRightsAsync(int userId, CancellationToken ct = default);
    Task SetUserOverrideAsync(int userId, SetUserOverrideRequest request, int adminUserId, CancellationToken ct = default);
}
