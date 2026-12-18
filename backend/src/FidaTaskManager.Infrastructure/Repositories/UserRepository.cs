using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class UserRepository : TenantRepositoryBase, IUserRepository
{
    private readonly IMemoryCache _cache;
    private readonly ITenantContext _tenant;

    public UserRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options, IMemoryCache cache, ITenantContext tenant)
        : base(factory, options)
    {
        _cache = cache;
        _tenant = tenant;
    }

    private string UsersCacheKey => $"{_tenant.ClientCode}:users";

    public Task<User?> GetByIdAsync(int userId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<User>("dbo.usp_FidaTM_User_GetById", new { UserId = userId }, ct);

    public Task<User?> GetByUsernameOrEmailAsync(string identifier, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<User>("dbo.usp_FidaTM_User_GetByUsernameOrEmail", new { Identifier = identifier.Trim() }, ct);

    public async Task<IReadOnlyList<User>> GetAllAsync(CancellationToken ct = default)
    {
        if (_cache.TryGetValue(UsersCacheKey, out IReadOnlyList<User>? cached) && cached is not null)
            return cached;

        var users = await QuerySpAsync<User>("dbo.usp_FidaTM_User_GetAll", null, ct);
        _cache.Set(UsersCacheKey, users, TimeSpan.FromMinutes(2));
        return users;
    }

    public async Task<int> CreateAsync(User user, CancellationToken ct = default)
    {
        var isSuper = user.RoleName == "SuperAdmin";
        var permLevel = user.RoleName switch { "SuperAdmin" or "Admin" => 1, "ProjectMaster" => 2, _ => 3 };
        var id = await ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_User_Create", new
        {
            user.Username, user.FullName, user.Email, user.PasswordHash,
            IsSuper = isSuper, PermissionLevel = permLevel, user.AvatarUrl, user.ThemePreference
        }, ct);
        _cache.Remove(UsersCacheKey);
        return id;
    }

    public async Task UpdateAsync(User user, CancellationToken ct = default)
    {
        var isSuper = user.RoleName == "SuperAdmin";
        var permLevel = user.RoleName switch { "SuperAdmin" or "Admin" => 1, "ProjectMaster" => 2, _ => 3 };
        await ExecuteSpAsync("dbo.usp_FidaTM_User_Update", new
        {
            user.UserId, user.FullName, user.Email, IsSuper = isSuper, PermissionLevel = permLevel, user.AvatarUrl
        }, ct);
        _cache.Remove(UsersCacheKey);
    }

    public async Task SetActiveAsync(int userId, bool isActive, int updatedBy, CancellationToken ct = default)
    {
        await ExecuteSpAsync("sec.usp_User_SetActive", new { UserId = userId, IsActive = isActive, UpdatedBy = updatedBy }, ct);
        _cache.Remove(UsersCacheKey);
    }

    public Task UpdateLoginSecurityAsync(User user, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_User_UpdateLoginSecurity", new { user.UserId, user.FailedLoginAttempts, user.LockedUntil }, ct);

    public Task UpdatePasswordAsync(int userId, string passwordHash, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_User_UpdatePassword", new { UserId = userId, PasswordHash = passwordHash }, ct);

    public Task UpdateThemeAsync(int userId, string theme, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_User_UpdateTheme", new { UserId = userId, Theme = theme }, ct);

    public Task SaveRefreshTokenAsync(RefreshToken token, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_RefreshToken_Save", new { token.UserId, token.TokenHash, token.ExpiresAt, token.IpAddress, token.UserAgent }, ct);

    public Task<RefreshToken?> GetRefreshTokenByHashAsync(string tokenHash, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<RefreshToken>("dbo.usp_FidaTM_RefreshToken_GetByHash", new { TokenHash = tokenHash }, ct);

    public Task RevokeRefreshTokenAsync(string tokenHash, string? replacedByHash = null, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_RefreshToken_Revoke", new { TokenHash = tokenHash, ReplacedByHash = replacedByHash }, ct);

    public Task RevokeAllUserTokensAsync(int userId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_RefreshToken_RevokeAllForUser", new { UserId = userId }, ct);
}
