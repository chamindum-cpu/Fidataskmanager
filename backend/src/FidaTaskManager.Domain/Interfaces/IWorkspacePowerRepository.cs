using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IWorkspacePowerRepository
{
    Task<IReadOnlyList<AutomationRule>> GetAutomationRulesAsync(CancellationToken ct = default);
    Task<int> CreateAutomationRuleAsync(AutomationRule rule, CancellationToken ct = default);
    Task ToggleAutomationRuleAsync(int ruleId, bool isActive, CancellationToken ct = default);
    Task RecordAutomationTriggerAsync(int ruleId, CancellationToken ct = default);
    Task DeleteAutomationRuleAsync(int ruleId, CancellationToken ct = default);

    Task<IReadOnlyList<ProjectDoc>> GetDocsAsync(int? taskId, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default);
    Task<int> SaveDocAsync(ProjectDoc doc, CancellationToken ct = default);
    Task DeleteDocAsync(int docId, CancellationToken ct = default);

    Task<IReadOnlyList<WorkloadMemberSummary>> GetWorkloadSummaryAsync(CancellationToken ct = default);
}
