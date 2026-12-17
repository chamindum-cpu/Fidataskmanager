namespace FidaTaskManager.Application.DTOs;

public sealed record UpdateSubTaskScheduleRequest(
    DateTime StartDate,
    DateTime EndDate,
    DateTime? ActualStartDate,
    DateTime? ActualEndDate);
