using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ITokenService
{
    string GenerateAccessToken(User user, string clientCode, out DateTime expiresAtUtc);
    string GenerateRefreshTokenRaw();
    string ComputeSha256(string input);
}
