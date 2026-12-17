using FidaTaskManager.Domain.Common;

namespace FidaTaskManager.Domain.Entities;

public sealed class Holiday : BaseEntity
{
    public int HolidayId { get => Id; set => Id = value; }
    public string Name { get; set; } = string.Empty;
    public DateTime HolidayDate { get; set; }
    public bool IsRecurring { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
