namespace FidaTaskManager.Application.DTOs;

public sealed record DashboardSummaryDto(int TodoCount, int InProgressCount, int CompletedCount, int TotalProjects);
