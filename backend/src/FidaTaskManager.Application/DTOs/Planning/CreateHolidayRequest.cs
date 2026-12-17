namespace FidaTaskManager.Application.DTOs;

public sealed record CreateHolidayRequest(string Name, DateTime HolidayDate, bool IsRecurring = false);
