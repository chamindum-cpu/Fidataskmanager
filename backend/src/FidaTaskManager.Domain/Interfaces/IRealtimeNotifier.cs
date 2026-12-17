using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IRealtimeNotifier
{
    Task NotifyUserAsync(string clientCode, int userId, Notification notification, CancellationToken ct = default);
}
