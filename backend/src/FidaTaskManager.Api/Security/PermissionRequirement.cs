using Microsoft.AspNetCore.Authorization;

namespace FidaTaskManager.Api.Security;

public sealed class PermissionRequirement : IAuthorizationRequirement
{
    public string PermissionCode { get; }

    public PermissionRequirement(string permissionCode) => PermissionCode = permissionCode;
}
