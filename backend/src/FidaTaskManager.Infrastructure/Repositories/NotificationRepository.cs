using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class NotificationRepository : TenantRepositoryBase, INotificationRepository
{
    public NotificationRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<Notification>> GetByUserAsync(int userId, int take = 50, CancellationToken ct = default) =>
        QuerySpAsync<Notification>("dbo.usp_FidaTM_Notification_GetByUser", new { UserId = userId, Take = take }, ct);

    public Task<int> CreateAsync(Notification n, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Notification_Create", new { n.UserId, n.Type, n.Title, n.Message, n.LinkUrl }, ct);

    public Task MarkAsReadAsync(int notificationId, int userId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Notification_MarkRead", new { NotificationId = notificationId, UserId = userId }, ct);

    public Task MarkAllAsReadAsync(int userId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Notification_MarkAllRead", new { UserId = userId }, ct);
}
