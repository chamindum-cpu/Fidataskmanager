namespace FidaTaskManager.Application.DTOs;

public sealed record CreateProjectRequest(string TaskName, int? ClientId, int PriorityId, DateTime StartDate, DateTime EndDate, string? Description, string? RichDescription, bool IsVisible = true, int? TemplateId = null);
