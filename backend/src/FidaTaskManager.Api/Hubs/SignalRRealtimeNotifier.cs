using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.SignalR;

namespace FidaTaskManager.Api.Hubs;

public sealed class SignalRRealtimeNotifier : IRealtimeNotifier
{
    private readonly IHubContext<NotificationHub> _hubContext;

    public SignalRRealtimeNotifier(IHubContext<NotificationHub> hubContext) => _hubContext = hubContext;

    public Task NotifyUserAsync(string clientCode, int userId, Notification notification, CancellationToken ct = default) =>
        _hubContext.Clients.Group(NotificationHub.BuildGroupName(clientCode, userId.ToString()))
            .SendAsync("ReceiveNotification", notification, ct);
}
