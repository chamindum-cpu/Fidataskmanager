namespace FidaTaskManager.Application.DTOs;

public sealed record MatrixProjectCardDto(int TaskId, string TaskName, string StatusName, DateTime StartDate, DateTime EndDate, string? ClientName);
