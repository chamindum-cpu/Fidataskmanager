using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class MilestoneRepository : TenantRepositoryBase, IMilestoneRepository
{
    public MilestoneRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<Milestone>> GetByTaskIdAsync(int taskId, CancellationToken ct = default) =>
        QuerySpAsync<Milestone>("dbo.usp_FidaTM_Milestone_GetByTaskId", new { TaskId = taskId }, ct);

    public Task<int> CreateAsync(Milestone m, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Milestone_Create", new { m.TaskId, m.SubTaskId, m.Title, m.Description, m.DueDate, m.CreatedBy }, ct);

    public Task ToggleCompleteAsync(int milestoneId, bool isCompleted, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Milestone_Toggle", new { MilestoneId = milestoneId, IsCompleted = isCompleted }, ct);

    public Task DeleteAsync(int milestoneId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Milestone_Delete", new { MilestoneId = milestoneId }, ct);
}
