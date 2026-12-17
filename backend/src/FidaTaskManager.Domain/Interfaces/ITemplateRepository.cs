using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ITemplateRepository
{
    Task<IReadOnlyList<ProjectTemplate>> GetAllAsync(CancellationToken ct = default);
    Task<ProjectTemplate?> GetByIdAsync(int templateId, CancellationToken ct = default);
    Task<int> CreateAsync(ProjectTemplate template, CancellationToken ct = default);
    Task UpdateAsync(ProjectTemplate template, CancellationToken ct = default);
    Task DeleteAsync(int templateId, CancellationToken ct = default);
}
