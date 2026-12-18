using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface IProjectService
{
    Task<DashboardSummaryDto> GetDashboardSummaryAsync(bool isAdmin, int viewerUserId, string viewerRole, CancellationToken ct = default);
    Task<IReadOnlyList<ProjectTask>> GetProjectsAsync(int? clientId, string? search, int? statusId, int? taskMasterId, bool isAdmin, int viewerUserId, string viewerRole, CancellationToken ct = default);
    Task<ProjectTask> GetByIdAsync(int taskId, CancellationToken ct = default);
    Task<ProjectAccessInfo> EnsureCanAccessProjectAsync(int taskId, int userId, string roleName, CancellationToken ct = default);
    Task<IReadOnlyList<ProjectHierarchyMember>> GetHierarchyAsync(int taskId, CancellationToken ct = default);
    Task UpsertHierarchyAsync(int taskId, UpsertProjectHierarchyRequest request, int currentUserId, string currentRole, CancellationToken ct = default);
    Task DeleteHierarchyAsync(int taskId, int targetUserId, int currentUserId, string currentRole, CancellationToken ct = default);
    Task<int> CreateAsync(CreateProjectRequest request, int currentUserId, CancellationToken ct = default);
    Task UpdateAsync(int taskId, UpdateProjectRequest request, int currentUserId, string currentRole, CancellationToken ct = default);
    Task UpdateCompanySignOffAsync(int taskId, CompanySignOffRequest request, int currentUserId, CancellationToken ct = default);
    Task DeleteAsync(int taskId, int currentUserId, string currentRole, CancellationToken ct = default);
    Task<byte[]> ExportSubTasksExcelAsync(int taskId, CancellationToken ct = default);
}
