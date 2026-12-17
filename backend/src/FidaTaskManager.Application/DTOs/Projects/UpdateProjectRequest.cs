namespace FidaTaskManager.Application.DTOs;

public sealed record UpdateProjectRequest(string TaskName, int TaskMasterId, int? ClientId, int PriorityId, int StatusId, DateTime StartDate, DateTime EndDate, string? Description, string? RichDescription, bool IsVisible);
