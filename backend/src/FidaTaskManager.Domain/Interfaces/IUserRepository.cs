using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(int userId, CancellationToken ct = default);
    Task<User?> GetByUsernameOrEmailAsync(string identifier, CancellationToken ct = default);
    Task<IReadOnlyList<User>> GetAllAsync(CancellationToken ct = default);
    Task<int> CreateAsync(User user, CancellationToken ct = default);
    Task UpdateAsync(User user, CancellationToken ct = default);
    Task SetActiveAsync(int userId, bool isActive, int updatedBy, CancellationToken ct = default);
    Task UpdateLoginSecurityAsync(User user, CancellationToken ct = default);
    Task UpdatePasswordAsync(int userId, string passwordHash, CancellationToken ct = default);
    Task UpdateThemeAsync(int userId, string theme, CancellationToken ct = default);
    Task SaveRefreshTokenAsync(RefreshToken token, CancellationToken ct = default);
    Task<RefreshToken?> GetRefreshTokenByHashAsync(string tokenHash, CancellationToken ct = default);
    Task RevokeRefreshTokenAsync(string tokenHash, string? replacedByHash = null, CancellationToken ct = default);
    Task RevokeAllUserTokensAsync(int userId, CancellationToken ct = default);
}
