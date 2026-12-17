using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace FidaTaskManager.Api.Hubs;

[Authorize]
public sealed class NotificationHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var clientCode = Context.User?.FindFirst("client_code")?.Value;
        var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!string.IsNullOrWhiteSpace(clientCode) && !string.IsNullOrWhiteSpace(userId))
            await Groups.AddToGroupAsync(Context.ConnectionId, BuildGroupName(clientCode, userId));

        await base.OnConnectedAsync();
    }

    public static string BuildGroupName(string clientCode, string userId) =>
        $"tenant:{clientCode.ToUpperInvariant()}:user:{userId}";
}
