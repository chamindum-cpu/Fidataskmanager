namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record SetCustomFieldValueRequest(
    int FieldId,
    string EntityType,
    int EntityId,
    string? FieldValue);
