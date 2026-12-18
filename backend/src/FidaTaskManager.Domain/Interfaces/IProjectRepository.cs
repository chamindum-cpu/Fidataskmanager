using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IProjectRepository
{
    Task<(int TodoCount, int InProgressCount, int CompletedCount, int TotalProjects)> GetSummaryAsync(bool includeHidden, CancellationToken ct = default);
    Task<IReadOnlyList<ProjectTask>> GetAllAsync(int? clientId, string? search, int? statusId, int? taskMasterId, bool includeHidden, CancellationToken ct = default);
    Task<ProjectTask?> GetByIdAsync(int taskId, CancellationToken ct = default);
    Task<int> CreateAsync(ProjectTask project, CancellationToken ct = default);
    Task UpdateAsync(ProjectTask project, CancellationToken ct = default);
    Task UpdateCompanySignOffAsync(int taskId, string? comment, bool isFidaSuccess, CancellationToken ct = default);
    Task SoftDeleteAsync(int taskId, CancellationToken ct = default);
}
