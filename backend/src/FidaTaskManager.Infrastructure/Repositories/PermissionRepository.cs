using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class PermissionRepository : TenantRepositoryBase, IPermissionRepository
{
    private sealed record RolePermRow(int RoleId, string PermissionCode);

    private readonly IMemoryCache _cache;
    private readonly ITenantContext _tenant;

    public PermissionRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options, IMemoryCache cache, ITenantContext tenant)
        : base(factory, options)
    {
        _cache = cache;
        _tenant = tenant;
    }

    private string UserPermKey(int userId) => $"{_tenant.ClientCode}:perms:user:{userId}";
    private string CatalogKey => $"{_tenant.ClientCode}:perms:catalog";

    public async Task<IReadOnlyList<string>> GetEffectivePermissionsAsync(int userId, CancellationToken ct = default)
    {
        var key = UserPermKey(userId);
        if (_cache.TryGetValue(key, out IReadOnlyList<string>? cached) && cached is not null)
            return cached;

        var perms = await QuerySpAsync<string>("sec.usp_GetEffectivePermissionsByUser", new { UserId = userId }, ct);
        _cache.Set(key, perms, TimeSpan.FromMinutes(3));
        return perms;
    }

    public async Task<IReadOnlyList<PermissionItem>> GetAllPermissionsAsync(CancellationToken ct = default)
    {
        if (_cache.TryGetValue(CatalogKey, out IReadOnlyList<PermissionItem>? cached) && cached is not null)
            return cached;

        var items = await QuerySpAsync<PermissionItem>("sec.usp_GetAllPermissions", null, ct);
        _cache.Set(CatalogKey, items, TimeSpan.FromMinutes(10));
        return items;
    }

    public Task<IReadOnlyList<RoleDefinition>> GetAllRolesAsync(CancellationToken ct = default) =>
        QuerySpAsync<RoleDefinition>("sec.usp_GetAllRoles", null, ct);

    public async Task<IReadOnlyList<(int RoleId, string PermissionCode)>> GetRolePermissionLinksAsync(CancellationToken ct = default)
    {
        var rows = await QuerySpAsync<RolePermRow>("sec.usp_GetRolePermissionLinks", null, ct);
        return rows.Select(r => (r.RoleId, r.PermissionCode)).ToList();
    }

    public async Task ReplaceRolePermissionsAsync(int roleId, IReadOnlyCollection<string> permissionCodes, CancellationToken ct = default)
    {
        await ExecuteSpAsync("sec.usp_ReplaceRolePermissions", new
        {
            RoleId = roleId,
            PermissionCodesCsv = string.Join(',', permissionCodes.Distinct())
        }, ct);

        // Clear memory cache entries by compacting small cache for immediate effect
        if (_cache is MemoryCache mc) mc.Compact(1.0);
    }

    public Task<IReadOnlyList<UserPermissionOverride>> GetUserOverridesAsync(int userId, CancellationToken ct = default) =>
        QuerySpAsync<UserPermissionOverride>("sec.usp_GetUserOverrides", new { UserId = userId }, ct);

    public async Task UpsertUserOverrideAsync(int userId, string permissionCode, string effect, int updatedBy, CancellationToken ct = default)
    {
        await ExecuteSpAsync("sec.usp_UpsertUserOverride", new
        {
            UserId = userId,
            PermissionCode = permissionCode,
            Effect = effect,
            UpdatedBy = updatedBy
        }, ct);

        _cache.Remove(UserPermKey(userId));
    }
}
