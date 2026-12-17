using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class ProjectRepository : TenantRepositoryBase, IProjectRepository
{
    private const string ProjectSelectSql = """
        SELECT t.TaskId,
               t.TaskName,
               t.TaskMasterId,
               u.UserRegName AS TaskMasterName,
               t.ClientID AS ClientId,
               c.ClientName,
               COALESCE(t.PriorityId, 2) AS PriorityId,
               p.PriorityName,
               COALESCE(t.StatusId, 1) AS StatusId,
               CASE WHEN s.StatusName = 'Cancle' THEN 'Cancelled' ELSE s.StatusName END AS StatusName,
               COALESCE(t.StartDate, GETUTCDATE()) AS StartDate,
               COALESCE(t.EndDate, GETUTCDATE()) AS EndDate,
               t.Description,
               t.RichDescription,
               COALESCE(t.IsVisible, CAST(1 AS BIT)) AS IsVisible,
               t.CompanyComment,
               COALESCE(t.ProjectSuccessByFida, CAST(0 AS BIT)) AS IsFidaSuccess
        FROM dbo.Task_v2 t
        LEFT JOIN dbo.UserReg u ON u.UserRegId = t.TaskMasterId
        LEFT JOIN dbo.Clients c ON c.ClientID = t.ClientID
        LEFT JOIN dbo.Priority p ON p.PriorityId = t.PriorityId
        LEFT JOIN dbo.Status s ON s.StatusId = t.StatusId
        """;

    public ProjectRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options)
        : base(factory, options) { }

    public Task<IReadOnlyList<ProjectTask>> GetAllAsync(
        int? clientId, string? search, int? statusId, int? taskMasterId, bool includeHidden, CancellationToken ct = default)
    {
        var sql = $"""
            {ProjectSelectSql}
            WHERE (@IncludeHidden = 1 OR COALESCE(t.IsVisible, 1) = 1)
              AND (@ClientId IS NULL OR t.ClientID = @ClientId)
              AND (@StatusId IS NULL OR t.StatusId = @StatusId)
              AND (@TaskMasterId IS NULL OR t.TaskMasterId = @TaskMasterId)
              AND (@Search IS NULL OR t.TaskName LIKE @SearchPattern OR u.UserRegName LIKE @SearchPattern OR CAST(t.TaskId AS VARCHAR(20)) = @Search)
            ORDER BY t.TaskId DESC
            """;

        var trimmed = string.IsNullOrWhiteSpace(search) ? null : search.Trim();
        return QueryAsync<ProjectTask>(sql, new
        {
            IncludeHidden = includeHidden ? 1 : 0,
            ClientId = clientId,
            StatusId = statusId,
            TaskMasterId = taskMasterId,
            Search = trimmed,
            SearchPattern = trimmed is null ? null : $"%{trimmed}%"
        }, ct);
    }

    public Task<ProjectTask?> GetByIdAsync(int taskId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<ProjectTask>(
            $"{ProjectSelectSql} WHERE t.TaskId = @TaskId",
            new { TaskId = taskId }, ct);

    public Task<int> CreateAsync(ProjectTask project, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.Task_v2
                (TaskName, TaskMasterId, ClientID, PriorityId, StatusId, StartDate, EndDate, Description, RichDescription, IsVisible)
            OUTPUT INSERTED.TaskId
            VALUES
                (@TaskName, @TaskMasterId, @ClientId, @PriorityId, @StatusId, @StartDate, @EndDate, @Description, @RichDescription, @IsVisible)
            """, project, ct);

    public Task UpdateAsync(ProjectTask project, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.Task_v2
            SET TaskName = @TaskName,
                TaskMasterId = @TaskMasterId,
                ClientID = @ClientId,
                PriorityId = @PriorityId,
                StatusId = @StatusId,
                StartDate = @StartDate,
                EndDate = @EndDate,
                Description = @Description,
                RichDescription = @RichDescription,
                IsVisible = @IsVisible
            WHERE TaskId = @TaskId
            """, project, ct);

    public Task UpdateCompanySignOffAsync(int taskId, string? comment, bool isFidaSuccess, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.Task_v2
            SET CompanyComment = @Comment,
                ProjectSuccessByFida = @IsFidaSuccess
            WHERE TaskId = @TaskId
            """, new { TaskId = taskId, Comment = comment, IsFidaSuccess = isFidaSuccess }, ct);

    public Task SoftDeleteAsync(int taskId, CancellationToken ct = default) =>
        ExecuteAsync(
            "UPDATE dbo.Task_v2 SET IsVisible = 0 WHERE TaskId = @TaskId",
            new { TaskId = taskId }, ct);
}
