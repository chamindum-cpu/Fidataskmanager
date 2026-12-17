namespace FidaTaskManager.Application.DTOs;

public sealed record UpdateSubTaskRequest(string SubTaskName, int PriorityId, int? DeveloperPriorityId, int StatusId, decimal WeightageValue, int CompletionPercentage, bool IsComplete, bool IsBudgeted, decimal? BudgetValue, decimal? AchievedValue, int? UnitId, DateTime StartDate, DateTime EndDate, DateTime? ActualStartDate, DateTime? ActualEndDate, string? Description, string? RichDescription);
