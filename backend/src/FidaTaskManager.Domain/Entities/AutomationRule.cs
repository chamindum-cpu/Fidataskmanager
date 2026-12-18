namespace FidaTaskManager.Domain.Entities;

public sealed class AutomationRule
{
    public int RuleId { get; set; }
    public string RuleName { get; set; } = string.Empty;
    public string TriggerType { get; set; } = string.Empty;
    public string ActionType { get; set; } = string.Empty;
    public string? ActionConfigJson { get; set; }
    public bool IsActive { get; set; } = true;
    public int TriggerCount { get; set; }
    public DateTime? LastTriggeredAt { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; }
}
