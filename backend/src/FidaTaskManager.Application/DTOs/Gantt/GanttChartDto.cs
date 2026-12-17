namespace FidaTaskManager.Application.DTOs;

public sealed record GanttChartDto(int TaskId, string TaskName, DateTime ProjectStart, DateTime ProjectEnd, int CriticalPathDurationDays, IReadOnlyList<GanttNodeDto> Nodes);
