using Dapper;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class SubTaskRepository : TenantRepositoryBase, ISubTaskRepository
{
    private const string SubTaskSelectSql = """
        SELECT st.SubTaskId,
               st.TaskId,
               t.TaskName,
               st.ParentSubTaskId,
               st.SubTaskName,
               COALESCE(st.PriorityId, 2) AS PriorityId,
               p.PriorityName,
               st.DeveloperPriorityLevel AS DeveloperPriorityId,
               COALESCE(st.StatusId, 1) AS StatusId,
               s.StatusName,
               st.UnitId,
               COALESCE(st.IsBudgeted, CAST(0 AS BIT)) AS IsBudgeted,
               st.BudgetValue,
               st.AchievedValue,
               COALESCE(st.WeightageValue, 1) AS WeightageValue,
               COALESCE(st.CompletionPercentage, 0) AS CompletionPercentage,
               COALESCE(st.IsComplete, CAST(0 AS BIT)) AS IsComplete,
               COALESCE(st.StartDate, GETUTCDATE()) AS StartDate,
               COALESCE(st.EndDate, GETUTCDATE()) AS EndDate,
               st.ActualStartDate,
               st.ActualEndDate,
               st.Description,
               st.RichDescription,
               st.ImageUrl
        FROM dbo.SubTask_v2 st
        INNER JOIN dbo.Task_v2 t ON t.TaskId = st.TaskId
        LEFT JOIN dbo.Priority p ON p.PriorityId = st.PriorityId
        LEFT JOIN dbo.Status s ON s.StatusId = st.StatusId
        """;

    public SubTaskRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options)
        : base(factory, options) { }

    public Task<IReadOnlyList<SubTask>> GetByTaskIdAsync(int taskId, CancellationToken ct = default) =>
        QueryAsync<SubTask>(
            $"{SubTaskSelectSql} WHERE st.TaskId = @TaskId ORDER BY st.SubTaskId",
            new { TaskId = taskId }, ct);

    public Task<IReadOnlyList<SubTask>> GetByAssigneeAsync(int userId, CancellationToken ct = default) =>
        QueryAsync<SubTask>($"""
            {SubTaskSelectSql}
            INNER JOIN dbo.SubTask_Assignees sa ON sa.SubTaskId = st.SubTaskId
            WHERE sa.UserRegId = @UserId
            ORDER BY st.EndDate ASC
            """, new { UserId = userId }, ct);

    public Task<IReadOnlyList<SubTask>> GetRecentProgressAsync(int page, int pageSize, CancellationToken ct = default) =>
        QueryAsync<SubTask>($"""
            {SubTaskSelectSql}
            ORDER BY st.SubTaskId DESC
            OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY
            """, new { Offset = Math.Max(0, (page - 1) * pageSize), PageSize = Math.Clamp(pageSize, 1, 100) }, ct);

    public Task<SubTask?> GetByIdAsync(int subTaskId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<SubTask>(
            $"{SubTaskSelectSql} WHERE st.SubTaskId = @SubTaskId",
            new { SubTaskId = subTaskId }, ct);

    public Task<int> CreateAsync(SubTask subTask, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.SubTask_v2
                (TaskId, ParentSubTaskId, SubTaskName, PriorityId, DeveloperPriorityLevel, StatusId, UnitId,
                 IsBudgeted, BudgetValue, AchievedValue, WeightageValue, CompletionPercentage, IsComplete,
                 StartDate, EndDate, ActualStartDate, ActualEndDate, Description, RichDescription, ImageUrl, CreatedDateTime)
            OUTPUT INSERTED.SubTaskId
            VALUES
                (@TaskId, @ParentSubTaskId, @SubTaskName, @PriorityId, @DeveloperPriorityId, @StatusId, @UnitId,
                 @IsBudgeted, @BudgetValue, @AchievedValue, @WeightageValue, @CompletionPercentage, @IsComplete,
                 @StartDate, @EndDate, @ActualStartDate, @ActualEndDate, @Description, @RichDescription, @ImageUrl, GETUTCDATE())
            """, subTask, ct);

    public Task UpdateAsync(SubTask subTask, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.SubTask_v2
            SET SubTaskName = @SubTaskName,
                PriorityId = @PriorityId,
                DeveloperPriorityLevel = @DeveloperPriorityId,
                StatusId = @StatusId,
                UnitId = @UnitId,
                IsBudgeted = @IsBudgeted,
                BudgetValue = @BudgetValue,
                AchievedValue = @AchievedValue,
                WeightageValue = @WeightageValue,
                CompletionPercentage = @CompletionPercentage,
                IsComplete = @IsComplete,
                StartDate = @StartDate,
                EndDate = @EndDate,
                ActualStartDate = @ActualStartDate,
                ActualEndDate = @ActualEndDate,
                Description = @Description,
                RichDescription = @RichDescription,
                ImageUrl = @ImageUrl
            WHERE SubTaskId = @SubTaskId
            """, subTask, ct);

    public Task UpdateProgressAsync(int subTaskId, int percentage, bool isComplete, int statusId, DateTime? actualStart, DateTime? actualEnd, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.SubTask_v2
            SET CompletionPercentage = @Percentage,
                IsComplete = @IsComplete,
                StatusId = @StatusId,
                ActualStartDate = COALESCE(@ActualStart, ActualStartDate),
                ActualEndDate = @ActualEnd
            WHERE SubTaskId = @SubTaskId
            """, new
            {
                SubTaskId = subTaskId,
                Percentage = percentage,
                IsComplete = isComplete,
                StatusId = statusId,
                ActualStart = actualStart,
                ActualEnd = actualEnd
            }, ct);

    public Task UpdateScheduleAsync(int subTaskId, DateTime startDate, DateTime endDate, DateTime? actualStartDate, DateTime? actualEndDate, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.SubTask_v2
            SET StartDate = @StartDate,
                EndDate = @EndDate,
                ActualStartDate = COALESCE(@ActualStartDate, ActualStartDate),
                ActualEndDate = COALESCE(@ActualEndDate, ActualEndDate)
            WHERE SubTaskId = @SubTaskId
            """, new
            {
                SubTaskId = subTaskId,
                StartDate = startDate,
                EndDate = endDate,
                ActualStartDate = actualStartDate,
                ActualEndDate = actualEndDate
            }, ct);

    public Task ReorderAsync(int subTaskId, int newSortOrder, CancellationToken ct = default) =>
        Task.CompletedTask;

    public Task SoftDeleteAsync(int subTaskId, CancellationToken ct = default) =>
        ExecuteAsync("DELETE FROM dbo.SubTask_v2 WHERE SubTaskId = @SubTaskId", new { SubTaskId = subTaskId }, ct);

    public Task<IReadOnlyList<User>> GetAssigneesAsync(int subTaskId, CancellationToken ct = default) =>
        QueryAsync<User>("""
            SELECT u.UserRegId AS UserId,
                   u.loginName AS Username,
                   COALESCE(u.UserRegName, u.loginName) AS FullName,
                   COALESCE(u.Email, '') AS Email,
                   u.ProfilePicture AS AvatarUrl
            FROM dbo.UserReg u
            INNER JOIN dbo.SubTask_Assignees sa ON sa.UserRegId = u.UserRegId
            WHERE sa.SubTaskId = @SubTaskId
            ORDER BY u.UserRegName
            """, new { SubTaskId = subTaskId }, ct);

    public async Task ReplaceAssigneesAsync(int subTaskId, IReadOnlyCollection<int> userIds, CancellationToken ct = default)
    {
        var st = await GetByIdAsync(subTaskId, ct);
        var taskId = st?.TaskId ?? 0;

        using var conn = OpenConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();
        await conn.ExecuteAsync(new CommandDefinition(
            "DELETE FROM dbo.SubTask_Assignees WHERE SubTaskId = @SubTaskId",
            new { SubTaskId = subTaskId }, tx, cancellationToken: ct));

        foreach (var uid in userIds.Distinct())
        {
            await conn.ExecuteAsync(new CommandDefinition(
                "INSERT INTO dbo.SubTask_Assignees (SubTaskId, UserRegId, TaskId) VALUES (@SubTaskId, @UserRegId, @TaskId)",
                new { SubTaskId = subTaskId, UserRegId = uid, TaskId = taskId }, tx, cancellationToken: ct));
        }

        tx.Commit();
    }

    public Task<IReadOnlyList<SubTaskDependency>> GetDependenciesByTaskIdAsync(int taskId, CancellationToken ct = default) =>
        QueryAsync<SubTaskDependency>("""
            SELECT d.Id AS DependencyId,
                   d.SubTaskId,
                   d.DependencySubTaskId AS DependsOnSubTaskId
            FROM dbo.SubTaskDependencystorage d
            INNER JOIN dbo.SubTask_v2 st ON st.SubTaskId = d.SubTaskId
            WHERE st.TaskId = @TaskId
            """, new { TaskId = taskId }, ct);

    public async Task ReplaceDependenciesAsync(int subTaskId, IReadOnlyCollection<int> dependsOnIds, CancellationToken ct = default)
    {
        var st = await GetByIdAsync(subTaskId, ct);
        var taskId = st?.TaskId ?? 0;

        using var conn = OpenConnection();
        conn.Open();
        using var tx = conn.BeginTransaction();
        await conn.ExecuteAsync(new CommandDefinition(
            "DELETE FROM dbo.SubTaskDependencystorage WHERE SubTaskId = @SubTaskId",
            new { SubTaskId = subTaskId }, tx, cancellationToken: ct));

        foreach (var depId in dependsOnIds.Where(d => d != subTaskId).Distinct())
        {
            await conn.ExecuteAsync(new CommandDefinition(
                "INSERT INTO dbo.SubTaskDependencystorage (TaskId, SubTaskId, DependencySubTaskId, CreatedDate, UpdatedDate) VALUES (@TaskId, @SubTaskId, @DependencySubTaskId, GETUTCDATE(), GETUTCDATE())",
                new { TaskId = taskId, SubTaskId = subTaskId, DependencySubTaskId = depId }, tx, cancellationToken: ct));
        }

        tx.Commit();
    }
}
