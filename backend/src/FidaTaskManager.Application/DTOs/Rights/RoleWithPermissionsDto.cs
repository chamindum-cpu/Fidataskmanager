namespace FidaTaskManager.Application.DTOs;

public sealed record RoleWithPermissionsDto(
    int RoleId,
    string RoleName,
    string? Description,
    bool IsSystem,
    IReadOnlyList<string> PermissionCodes);
