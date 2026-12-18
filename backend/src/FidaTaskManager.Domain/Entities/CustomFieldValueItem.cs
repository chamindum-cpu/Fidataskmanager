namespace FidaTaskManager.Domain.Entities;

public sealed class CustomFieldValueItem
{
    public int FieldId { get; set; }
    public string FieldName { get; set; } = string.Empty;
    public string FieldType { get; set; } = "text";
    public string? OptionsJson { get; set; }
    public string? FieldValue { get; set; }
}
