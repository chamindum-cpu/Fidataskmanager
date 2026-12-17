using System.Security.Cryptography;
using System.Text;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Infrastructure.Security;

public sealed class BcryptPasswordHasher : IPasswordHasher
{
    private const int WorkFactor = 12;
    private const string LegacySalt = "taskman_salt_2025";

    public string Hash(string plainTextPassword) =>
        BCrypt.Net.BCrypt.HashPassword(plainTextPassword, WorkFactor);

    public bool Verify(string plainTextPassword, string passwordHash)
    {
        if (string.IsNullOrWhiteSpace(passwordHash) || string.IsNullOrEmpty(plainTextPassword))
            return false;

        if (passwordHash.StartsWith("$2", StringComparison.Ordinal))
            return BCrypt.Net.BCrypt.Verify(plainTextPassword, passwordHash);

        if (passwordHash.Length == 40)
        {
            using var hmac = new HMACSHA1(Encoding.UTF8.GetBytes(LegacySalt));
            var computed = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(plainTextPassword))).ToLowerInvariant();
            return CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(computed),
                Encoding.UTF8.GetBytes(passwordHash.ToLowerInvariant()));
        }

        return false;
    }
}
