using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IMilestoneRepository
{
    Task<IReadOnlyList<Milestone>> GetByTaskIdAsync(int taskId, CancellationToken ct = default);
    Task<int> CreateAsync(Milestone milestone, CancellationToken ct = default);
    Task ToggleCompleteAsync(int milestoneId, bool isCompleted, CancellationToken ct = default);
    Task DeleteAsync(int milestoneId, CancellationToken ct = default);
}
