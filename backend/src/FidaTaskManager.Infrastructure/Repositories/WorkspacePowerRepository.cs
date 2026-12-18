using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

/// <summary>
/// 100% Stored-Procedure repository for Workflow Automations, Collaborative Docs / Wiki,
/// and Team Workload / Capacity analytics.
/// </summary>
public sealed class WorkspacePowerRepository : TenantRepositoryBase, IWorkspacePowerRepository
{
    public WorkspacePowerRepository(ITenantConnectionFactory connectionFactory, IOptions<DatabaseOptions> options)
        : base(connectionFactory, options) { }

    public Task<IReadOnlyList<AutomationRule>> GetAutomationRulesAsync(CancellationToken ct = default) =>
        QuerySpAsync<AutomationRule>("pm.usp_Automation_GetAll", null, ct);

    public Task<int> CreateAutomationRuleAsync(AutomationRule rule, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("pm.usp_Automation_Create", new
        {
            rule.RuleName,
            rule.TriggerType,
            rule.ActionType,
            rule.ActionConfigJson,
            rule.CreatedBy
        }, ct);

    public Task ToggleAutomationRuleAsync(int ruleId, bool isActive, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Automation_Toggle", new { RuleId = ruleId, IsActive = isActive }, ct);

    public Task RecordAutomationTriggerAsync(int ruleId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Automation_RecordTrigger", new { RuleId = ruleId }, ct);

    public Task DeleteAutomationRuleAsync(int ruleId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Automation_Delete", new { RuleId = ruleId }, ct);

    public Task<IReadOnlyList<ProjectDoc>> GetDocsAsync(int? taskId, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default) =>
        QuerySpAsync<ProjectDoc>("pm.usp_Doc_GetAll", new { TaskId = taskId, ViewerUserId = viewerUserId, ViewerRole = viewerRole }, ct);

    public Task<int> SaveDocAsync(ProjectDoc doc, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("pm.usp_Doc_Save", new
        {
            DocId = doc.DocId > 0 ? (int?)doc.DocId : null,
            doc.TaskId,
            doc.Title,
            doc.ContentHtml,
            doc.UpdatedBy
        }, ct);

    public Task DeleteDocAsync(int docId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Doc_Delete", new { DocId = docId }, ct);

    public Task<IReadOnlyList<WorkloadMemberSummary>> GetWorkloadSummaryAsync(CancellationToken ct = default) =>
        QuerySpAsync<WorkloadMemberSummary>("pm.usp_Workload_GetSummary", null, ct);
}
