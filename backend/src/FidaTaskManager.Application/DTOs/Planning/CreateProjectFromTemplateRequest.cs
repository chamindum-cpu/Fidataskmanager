namespace FidaTaskManager.Application.DTOs;

public sealed record CreateProjectFromTemplateRequest(int TemplateId, string ProjectName, int? ClientId, int PriorityId, DateTime StartDate);
