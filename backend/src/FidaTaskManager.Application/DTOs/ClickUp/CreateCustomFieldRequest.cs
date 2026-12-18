namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record CreateCustomFieldRequest(
    string EntityType,
    string FieldName,
    string FieldType = "text",
    string? OptionsJson = null);
