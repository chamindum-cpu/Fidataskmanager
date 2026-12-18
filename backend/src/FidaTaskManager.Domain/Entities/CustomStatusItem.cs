namespace FidaTaskManager.Domain.Entities;

public sealed class CustomStatusItem
{
    public int CustomStatusId { get; set; }
    public int? TaskId { get; set; }
    public string StatusName { get; set; } = string.Empty;
    public string ColorHex { get; set; } = "#18A5DD";
    public int MappedStatusId { get; set; } = 1;
    public int SortOrder { get; set; }
}
