using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class ProjectRepository : TenantRepositoryBase, IProjectRepository
{
    private sealed record SummaryRow(int TodoCount, int InProgressCount, int CompletedCount, int TotalProjects);

    public ProjectRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public async Task<(int TodoCount, int InProgressCount, int CompletedCount, int TotalProjects)> GetSummaryAsync(
        bool includeHidden, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default)
    {
        var row = await QuerySingleOrDefaultSpAsync<SummaryRow>(
            "dbo.usp_FidaTM_Project_GetSummary",
            new { IncludeHidden = includeHidden, ViewerUserId = viewerUserId, ViewerRole = viewerRole },
            ct);
        return row is null ? (0, 0, 0, 0) : (row.TodoCount, row.InProgressCount, row.CompletedCount, row.TotalProjects);
    }

    public Task<IReadOnlyList<ProjectTask>> GetAllAsync(
        int? clientId, string? search, int? statusId, int? taskMasterId, bool includeHidden,
        int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default) =>
        QuerySpAsync<ProjectTask>("dbo.usp_FidaTM_Project_GetAll", new
        {
            ClientId = clientId,
            Search = string.IsNullOrWhiteSpace(search) ? null : search.Trim(),
            StatusId = statusId,
            TaskMasterId = taskMasterId,
            IncludeHidden = includeHidden,
            ViewerUserId = viewerUserId,
            ViewerRole = viewerRole
        }, ct);

    public Task<ProjectTask?> GetByIdAsync(int taskId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<ProjectTask>("dbo.usp_FidaTM_Project_GetById", new { TaskId = taskId }, ct);

    public Task<int> CreateAsync(ProjectTask project, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Project_Create", new
        {
            project.TaskName, project.TaskMasterId, project.ClientId, project.PriorityId, project.StatusId,
            project.StartDate, project.EndDate, project.Description, project.RichDescription, project.IsVisible
        }, ct);

    public Task UpdateAsync(ProjectTask project, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Project_Update", new
        {
            project.TaskId, project.TaskName, project.TaskMasterId, project.ClientId, project.PriorityId, project.StatusId,
            project.StartDate, project.EndDate, project.Description, project.RichDescription, project.IsVisible
        }, ct);

    public Task UpdateCompanySignOffAsync(int taskId, string? comment, bool isFidaSuccess, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Project_UpdateCompanySignOff", new { TaskId = taskId, Comment = comment, IsFidaSuccess = isFidaSuccess }, ct);

    public Task SoftDeleteAsync(int taskId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Project_SoftDelete", new { TaskId = taskId }, ct);

    public Task<IReadOnlyList<ProjectHierarchyMember>> GetHierarchyAsync(int taskId, CancellationToken ct = default) =>
        QuerySpAsync<ProjectHierarchyMember>("pm.usp_ProjectHierarchy_GetByProject", new { TaskId = taskId }, ct);

    public Task UpsertHierarchyAsync(int taskId, int userId, int hierarchyLevel, string roleTitle, bool canManageGantt, int assignedBy, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_ProjectHierarchy_Upsert", new
        {
            TaskId = taskId,
            UserId = userId,
            HierarchyLevel = hierarchyLevel,
            RoleTitle = roleTitle,
            CanManageGantt = canManageGantt,
            AssignedBy = assignedBy
        }, ct);

    public Task DeleteHierarchyAsync(int taskId, int userId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_ProjectHierarchy_Delete", new { TaskId = taskId, UserId = userId }, ct);

    public async Task<ProjectAccessInfo> GetProjectAccessAsync(int taskId, int userId, string roleName, CancellationToken ct = default) =>
        await QuerySingleOrDefaultSpAsync<ProjectAccessInfo>(
            "pm.usp_Project_CanUserAccess",
            new { TaskId = taskId, UserId = userId, RoleName = roleName },
            ct) ?? new ProjectAccessInfo();
}
