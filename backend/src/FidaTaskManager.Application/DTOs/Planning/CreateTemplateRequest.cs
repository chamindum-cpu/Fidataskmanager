namespace FidaTaskManager.Application.DTOs;

public sealed record CreateTemplateRequest(string TemplateName, string Section, string TimeRange, string? Description, string? ExcludedHolidayIdsJson, string StructureJson);
