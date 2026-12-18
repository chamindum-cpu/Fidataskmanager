namespace FidaTaskManager.Domain.Entities;

public sealed class CustomFieldDefinition
{
    public int FieldId { get; set; }
    public string EntityType { get; set; } = "SubTask";
    public string FieldName { get; set; } = string.Empty;
    public string FieldType { get; set; } = "text";
    public string? OptionsJson { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}
