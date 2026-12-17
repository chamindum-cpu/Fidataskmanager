namespace FidaTaskManager.Application.DTOs;

public sealed record GanttNodeDto(int SubTaskId, int? ParentSubTaskId, string Name, DateTime StartDate, DateTime EndDate, DateTime? ActualStartDate, DateTime? ActualEndDate, int CompletionPercentage, decimal WeightageValue, int DurationDays, int EarlyStartDay, int EarlyFinishDay, int LateStartDay, int LateFinishDay, int SlackDays, bool IsCritical, IReadOnlyList<int> DependsOnIds);
