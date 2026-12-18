using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IProjectRepository
{
    Task<(int TodoCount, int InProgressCount, int CompletedCount, int TotalProjects)> GetSummaryAsync(bool includeHidden, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default);
    Task<IReadOnlyList<ProjectTask>> GetAllAsync(int? clientId, string? search, int? statusId, int? taskMasterId, bool includeHidden, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default);
    Task<ProjectTask?> GetByIdAsync(int taskId, CancellationToken ct = default);
    Task<int> CreateAsync(ProjectTask project, CancellationToken ct = default);
    Task UpdateAsync(ProjectTask project, CancellationToken ct = default);
    Task UpdateCompanySignOffAsync(int taskId, string? comment, bool isFidaSuccess, CancellationToken ct = default);
    Task SoftDeleteAsync(int taskId, CancellationToken ct = default);
    Task<IReadOnlyList<ProjectHierarchyMember>> GetHierarchyAsync(int taskId, CancellationToken ct = default);
    Task UpsertHierarchyAsync(int taskId, int userId, int hierarchyLevel, string roleTitle, bool canManageGantt, int assignedBy, CancellationToken ct = default);
    Task DeleteHierarchyAsync(int taskId, int userId, CancellationToken ct = default);
    Task<ProjectAccessInfo> GetProjectAccessAsync(int taskId, int userId, string roleName, CancellationToken ct = default);
}
