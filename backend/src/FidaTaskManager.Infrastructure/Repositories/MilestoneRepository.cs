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
        QueryAsync<Milestone>("""
            SELECT MilestoneId, COALESCE(TaskManId, 0) AS TaskId, SubTaskId, MilestoneName AS Title,
                   CAST(Description AS NVARCHAR(MAX)) AS Description, COALESCE(Date, GETUTCDATE()) AS DueDate,
                   CASE WHEN COALESCE(Progress, 0) >= 100 THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END AS IsCompleted,
                   COALESCE(MilestoneUserId, 0) AS CreatedBy
            FROM dbo.Milestone
            WHERE TaskManId = @TaskId
            ORDER BY Date ASC
            """, new { TaskId = taskId }, ct);

    public Task<int> CreateAsync(Milestone milestone, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.Milestone (TaskManId, SubTaskId, MilestoneName, Description, Date, Progress, MilestoneUserId)
            OUTPUT INSERTED.MilestoneId
            VALUES (@TaskId, @SubTaskId, @Title, @Description, @DueDate, 0, @CreatedBy)
            """, milestone, ct);

    public Task ToggleCompleteAsync(int milestoneId, bool isCompleted, CancellationToken ct = default) =>
        ExecuteAsync("UPDATE dbo.Milestone SET Progress = @Progress WHERE MilestoneId = @MilestoneId",
            new { MilestoneId = milestoneId, Progress = isCompleted ? 100 : 0 }, ct);

    public Task DeleteAsync(int milestoneId, CancellationToken ct = default) =>
        ExecuteAsync("DELETE FROM dbo.Milestone WHERE MilestoneId = @MilestoneId", new { MilestoneId = milestoneId }, ct);
}
