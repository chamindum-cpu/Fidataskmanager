namespace FidaTaskManager.Application.DTOs;

public sealed record UpdateRolePermissionsRequest(IReadOnlyCollection<string> PermissionCodes);
