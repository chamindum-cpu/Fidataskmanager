using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class UserRepository : TenantRepositoryBase, IUserRepository
{
    private const string UserSelectSql = """
        SELECT UserRegId AS UserId,
               loginName AS Username,
               COALESCE(UserRegName, loginName) AS FullName,
               COALESCE(Email, '') AS Email,
               Password AS PasswordHash,
               CASE
                   WHEN IsSuper = 1 THEN 'SuperAdmin'
                   WHEN PermissionLevel = 1 THEN 'Admin'
                   WHEN PermissionLevel = 2 THEN 'ProjectMaster'
                   ELSE 'Staff'
               END AS RoleName,
               ProfilePicture AS AvatarUrl,
               COALESCE(theme, 'light') AS ThemePreference,
               CAST(1 AS BIT) AS IsActive,
               COALESCE(FailedLoginAttempts, 0) AS FailedLoginAttempts,
               LockedUntil
        FROM dbo.UserReg
        """;

    public UserRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options)
        : base(factory, options) { }

    public Task<User?> GetByIdAsync(int userId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<User>(
            $"{UserSelectSql} WHERE UserRegId = @UserId",
            new { UserId = userId }, ct);

    public Task<User?> GetByUsernameOrEmailAsync(string identifier, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<User>(
            $"{UserSelectSql} WHERE loginName = @Identifier OR Email = @Identifier",
            new { Identifier = identifier.Trim() }, ct);

    public Task<IReadOnlyList<User>> GetAllAsync(CancellationToken ct = default) =>
        QueryAsync<User>($"{UserSelectSql} ORDER BY UserRegName", null, ct);

    public Task<int> CreateAsync(User user, CancellationToken ct = default)
    {
        var isSuper = user.RoleName == "SuperAdmin";
        var permLevel = user.RoleName switch
        {
            "SuperAdmin" or "Admin" => 1,
            "ProjectMaster" => 2,
            _ => 3
        };

        return ExecuteScalarAsync<int>("""
            INSERT INTO dbo.UserReg (loginName, UserRegName, Email, Password, IsSuper, PermissionLevel, ProfilePicture, theme, IsInternal)
            OUTPUT INSERTED.UserRegId
            VALUES (@Username, @FullName, @Email, @PasswordHash, @IsSuper, @PermissionLevel, @AvatarUrl, @ThemePreference, 1)
            """, new
            {
                user.Username,
                user.FullName,
                user.Email,
                user.PasswordHash,
                IsSuper = isSuper,
                PermissionLevel = permLevel,
                user.AvatarUrl,
                user.ThemePreference
            }, ct);
    }

    public Task UpdateAsync(User user, CancellationToken ct = default)
    {
        var isSuper = user.RoleName == "SuperAdmin";
        var permLevel = user.RoleName switch
        {
            "SuperAdmin" or "Admin" => 1,
            "ProjectMaster" => 2,
            _ => 3
        };

        return ExecuteAsync("""
            UPDATE dbo.UserReg
            SET UserRegName = @FullName,
                Email = @Email,
                IsSuper = @IsSuper,
                PermissionLevel = @PermissionLevel,
                ProfilePicture = @AvatarUrl
            WHERE UserRegId = @UserId
            """, new
            {
                user.UserId,
                user.FullName,
                user.Email,
                IsSuper = isSuper,
                PermissionLevel = permLevel,
                user.AvatarUrl
            }, ct);
    }

    public Task UpdateLoginSecurityAsync(User user, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.UserReg
            SET FailedLoginAttempts = @FailedLoginAttempts,
                LockedUntil = @LockedUntil
            WHERE UserRegId = @UserId
            """, user, ct);

    public Task UpdatePasswordAsync(int userId, string passwordHash, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.UserReg
            SET Password = @PasswordHash,
                FailedLoginAttempts = 0,
                LockedUntil = NULL
            WHERE UserRegId = @UserId
            """, new { UserId = userId, PasswordHash = passwordHash }, ct);

    public Task UpdateThemeAsync(int userId, string theme, CancellationToken ct = default) =>
        ExecuteAsync(
            "UPDATE dbo.UserReg SET theme = @Theme WHERE UserRegId = @UserId",
            new { UserId = userId, Theme = theme }, ct);

    public Task SaveRefreshTokenAsync(RefreshToken token, CancellationToken ct = default) =>
        ExecuteAsync("""
            INSERT INTO dbo.RefreshTokens (UserId, TokenHash, ExpiresAt, IpAddress, UserAgent)
            VALUES (@UserId, @TokenHash, @ExpiresAt, @IpAddress, @UserAgent)
            """, token, ct);

    public Task<RefreshToken?> GetRefreshTokenByHashAsync(string tokenHash, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<RefreshToken>(
            "SELECT * FROM dbo.RefreshTokens WHERE TokenHash = @TokenHash",
            new { TokenHash = tokenHash }, ct);

    public Task RevokeRefreshTokenAsync(string tokenHash, string? replacedByHash = null, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.RefreshTokens
            SET RevokedAt = SYSUTCDATETIME(),
                ReplacedByHash = @ReplacedByHash
            WHERE TokenHash = @TokenHash
            """, new { TokenHash = tokenHash, ReplacedByHash = replacedByHash }, ct);

    public Task RevokeAllUserTokensAsync(int userId, CancellationToken ct = default) =>
        ExecuteAsync(
            "UPDATE dbo.RefreshTokens SET RevokedAt = SYSUTCDATETIME() WHERE UserId = @UserId AND RevokedAt IS NULL",
            new { UserId = userId }, ct);
}
