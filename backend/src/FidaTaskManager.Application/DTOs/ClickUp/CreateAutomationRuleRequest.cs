namespace FidaTaskManager.Application.DTOs.ClickUp;

public sealed record CreateAutomationRuleRequest(
    string RuleName,
    string TriggerType,
    string ActionType,
    string? ActionConfigJson = null);
