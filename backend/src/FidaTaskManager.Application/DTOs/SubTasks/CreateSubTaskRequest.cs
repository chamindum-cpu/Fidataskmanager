namespace FidaTaskManager.Application.DTOs;

public sealed record CreateSubTaskRequest(int TaskId, int? ParentSubTaskId, string SubTaskName, int PriorityId, decimal WeightageValue, DateTime StartDate, DateTime EndDate, string? Description, string? RichDescription, bool IsBudgeted, decimal? BudgetValue, int? UnitId, bool IsComplete, IReadOnlyCollection<int>? AssigneeIds, IReadOnlyCollection<int>? DependencyIds);
