using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class Client : AuditableEntity
{
    public int ClientId { get => Id; set => Id = value; }
    public string ClientName { get; set; } = string.Empty;
    public string? ClientCode { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public bool IsActive { get; set; } = true;
}
