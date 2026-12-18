using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface IAutomationEngine
{
    Task OnSubTaskCreatedAsync(SubTask subTask, int actorUserId, CancellationToken ct = default);
    Task OnSubTaskProgressChangedAsync(SubTask subTask, bool newlyCompleted, int actorUserId, CancellationToken ct = default);
}
