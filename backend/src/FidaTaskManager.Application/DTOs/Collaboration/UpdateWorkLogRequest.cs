namespace FidaTaskManager.Application.DTOs;

public sealed record UpdateWorkLogRequest(DateTime StartTime, DateTime? EndTime, string? Notes);
