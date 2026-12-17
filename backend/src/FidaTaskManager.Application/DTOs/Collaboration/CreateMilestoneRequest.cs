namespace FidaTaskManager.Application.DTOs;

public sealed record CreateMilestoneRequest(int TaskId, int? SubTaskId, string Title, string? Description, DateTime DueDate);
