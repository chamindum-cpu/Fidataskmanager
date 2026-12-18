using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.DTOs;

public sealed record UserRightsDto(
    int UserId,
    IReadOnlyList<string> EffectivePermissions,
    IReadOnlyList<UserPermissionOverride> Overrides);
