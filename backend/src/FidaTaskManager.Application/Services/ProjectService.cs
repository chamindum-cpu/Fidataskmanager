using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class ProjectService : IProjectService
{
    private readonly IProjectRepository _projects;
    private readonly ISubTaskRepository _subTasks;
    private readonly IHtmlSanitizerService _sanitizer;
    private readonly IExcelExportService _excel;
    private readonly IAuditLogRepository _audit;

    public ProjectService(IProjectRepository projects, ISubTaskRepository subTasks, IHtmlSanitizerService sanitizer, IExcelExportService excel, IAuditLogRepository audit)
    {
        _projects = projects;
        _subTasks = subTasks;
        _sanitizer = sanitizer;
        _excel = excel;
        _audit = audit;
    }

    public async Task<DashboardSummaryDto> GetDashboardSummaryAsync(bool isAdmin, int viewerUserId, string viewerRole, CancellationToken ct = default)
    {
        var s = await _projects.GetSummaryAsync(isAdmin, viewerUserId, viewerRole, ct);
        return new DashboardSummaryDto(s.TodoCount, s.InProgressCount, s.CompletedCount, s.TotalProjects);
    }

    public Task<IReadOnlyList<ProjectTask>> GetProjectsAsync(int? clientId, string? search, int? statusId, int? taskMasterId, bool isAdmin, int viewerUserId, string viewerRole, CancellationToken ct = default) =>
        _projects.GetAllAsync(clientId, search, statusId, taskMasterId, isAdmin, viewerUserId, viewerRole, ct);

    public async Task<ProjectTask> GetByIdAsync(int taskId, CancellationToken ct = default) =>
        await _projects.GetByIdAsync(taskId, ct) ?? throw new NotFoundException("Project", taskId);

    public async Task<ProjectAccessInfo> EnsureCanAccessProjectAsync(int taskId, int userId, string roleName, CancellationToken ct = default)
    {
        _ = await GetByIdAsync(taskId, ct);
        var access = await _projects.GetProjectAccessAsync(taskId, userId, roleName, ct);
        if (!access.CanView)
            throw new ForbiddenDomainException("You do not have access to this project.");
        return access;
    }

    public Task<IReadOnlyList<ProjectHierarchyMember>> GetHierarchyAsync(int taskId, CancellationToken ct = default) =>
        _projects.GetHierarchyAsync(taskId, ct);

    public async Task UpsertHierarchyAsync(int taskId, UpsertProjectHierarchyRequest request, int currentUserId, string currentRole, CancellationToken ct = default)
    {
        var project = await GetByIdAsync(taskId, ct);
        EnsureOwnerOrAdmin(project, currentUserId, currentRole);

        var level = Math.Clamp(request.HierarchyLevel, 1, 4);
        var roleTitle = string.IsNullOrWhiteSpace(request.RoleTitle)
            ? level switch { 1 => "Project Owner", 2 => "Team Lead", 3 => "Team Member", _ => "Viewer" }
            : request.RoleTitle.Trim();

        await _projects.UpsertHierarchyAsync(taskId, request.UserId, level, roleTitle, request.CanManageGantt || level <= 2, currentUserId, ct);
        await _audit.WriteAsync(new AuditLog { UserId = currentUserId, Action = "UPDATE_PROJECT_HIERARCHY", EntityType = "Project", EntityId = taskId.ToString() }, ct);
    }

    public async Task DeleteHierarchyAsync(int taskId, int targetUserId, int currentUserId, string currentRole, CancellationToken ct = default)
    {
        var project = await GetByIdAsync(taskId, ct);
        EnsureOwnerOrAdmin(project, currentUserId, currentRole);
        await _projects.DeleteHierarchyAsync(taskId, targetUserId, ct);
    }

    public async Task<int> CreateAsync(CreateProjectRequest request, int currentUserId, CancellationToken ct = default)
    {
        var id = await _projects.CreateAsync(new ProjectTask
        {
            TaskName = request.TaskName.Trim(),
            TaskMasterId = currentUserId,
            ClientId = request.ClientId,
            PriorityId = request.PriorityId,
            StatusId = 1,
            StartDate = request.StartDate,
            EndDate = request.EndDate,
            Description = request.Description,
            RichDescription = _sanitizer.Sanitize(request.RichDescription),
            IsVisible = request.IsVisible
        }, ct);

        // Automatically seed creator as Level 1 Project Owner in pm.ProjectHierarchy
        await _projects.UpsertHierarchyAsync(id, currentUserId, 1, "Project Owner", true, currentUserId, ct);
        await _audit.WriteAsync(new AuditLog { UserId = currentUserId, Action = "CREATE_PROJECT", EntityType = "Project", EntityId = id.ToString() }, ct);
        return id;
    }

    public async Task UpdateAsync(int taskId, UpdateProjectRequest request, int currentUserId, string currentRole, CancellationToken ct = default)
    {
        var existing = await GetByIdAsync(taskId, ct);

        existing.TaskName = request.TaskName.Trim();
        existing.TaskMasterId = request.TaskMasterId;
        existing.ClientId = request.ClientId;
        existing.PriorityId = request.PriorityId;
        existing.StatusId = request.StatusId;
        existing.StartDate = request.StartDate;
        existing.EndDate = request.EndDate;
        existing.Description = request.Description;
        existing.RichDescription = _sanitizer.Sanitize(request.RichDescription);
        existing.IsVisible = request.IsVisible;

        await _projects.UpdateAsync(existing, ct);
    }

    public async Task UpdateCompanySignOffAsync(int taskId, CompanySignOffRequest request, int currentUserId, CancellationToken ct = default)
    {
        var existing = await GetByIdAsync(taskId, ct);
        existing.UpdateCompanySignOff(request.CompanyComment, request.IsFidaSuccess);
        await _projects.UpdateCompanySignOffAsync(taskId, request.CompanyComment, request.IsFidaSuccess, ct);
        await _audit.WriteAsync(new AuditLog { UserId = currentUserId, Action = "UPDATE_FIDA_SIGNOFF", EntityType = "Project", EntityId = taskId.ToString() }, ct);
    }

    public async Task DeleteAsync(int taskId, int currentUserId, string currentRole, CancellationToken ct = default)
    {
        var existing = await GetByIdAsync(taskId, ct);
        EnsureOwnerOrAdmin(existing, currentUserId, currentRole);
        await _projects.SoftDeleteAsync(taskId, ct);
        await _audit.WriteAsync(new AuditLog { UserId = currentUserId, Action = "DELETE_PROJECT", EntityType = "Project", EntityId = taskId.ToString() }, ct);
    }

    public async Task<byte[]> ExportSubTasksExcelAsync(int taskId, CancellationToken ct = default)
    {
        var project = await GetByIdAsync(taskId, ct);
        var subTasks = await _subTasks.GetByTaskIdAsync(taskId, ct);
        return _excel.ExportProjectSubTasks(project, subTasks);
    }

    private static void EnsureOwnerOrAdmin(ProjectTask project, int currentUserId, string currentRole)
    {
        if (currentRole is not ("SuperAdmin" or "Admin") && project.TaskMasterId != currentUserId)
            throw new ForbiddenDomainException("Only the Project Owner or an Admin can manage this project.");
    }
}
