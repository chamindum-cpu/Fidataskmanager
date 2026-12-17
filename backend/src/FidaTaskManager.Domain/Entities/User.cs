using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class User : AuditableEntity
{
    public int UserId { get => Id; set => Id = value; }
    public string Username { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string RoleName { get; set; } = "Staff";
    public string? AvatarUrl { get; set; }
    public string ThemePreference { get; set; } = "light";
    public bool IsActive { get; set; } = true;
    public int FailedLoginAttempts { get; set; }
    public DateTime? LockedUntil { get; set; }

    public bool IsLockedOut(DateTime utcNow) =>
        LockedUntil.HasValue && LockedUntil.Value > utcNow;

    public void RecordFailedLogin(DateTime utcNow, int maxAttempts = 5, int lockoutMinutes = 15)
    {
        FailedLoginAttempts++;
        if (FailedLoginAttempts >= maxAttempts)
            LockedUntil = utcNow.AddMinutes(lockoutMinutes);
        Touch();
    }

    public void ResetLoginFailures()
    {
        FailedLoginAttempts = 0;
        LockedUntil = null;
        Touch();
    }
}
