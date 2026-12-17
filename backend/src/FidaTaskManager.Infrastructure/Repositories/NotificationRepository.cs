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
        QueryAsync<Notification>("SELECT TOP (@Take) * FROM dbo.Notifications WHERE UserId = @UserId ORDER BY CreatedAt DESC",
            new { UserId = userId, Take = Math.Clamp(take, 1, 200) }, ct);

    public Task<int> CreateAsync(Notification notification, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.Notifications (UserId, Type, Title, Message, LinkUrl)
            OUTPUT INSERTED.NotificationId
            VALUES (@UserId, @Type, @Title, @Message, @LinkUrl)
            """, notification, ct);

    public Task MarkAsReadAsync(int notificationId, int userId, CancellationToken ct = default) =>
        ExecuteAsync("UPDATE dbo.Notifications SET IsRead = 1 WHERE NotificationId = @NotificationId AND UserId = @UserId",
            new { NotificationId = notificationId, UserId = userId }, ct);

    public Task MarkAllAsReadAsync(int userId, CancellationToken ct = default) =>
        ExecuteAsync("UPDATE dbo.Notifications SET IsRead = 1 WHERE UserId = @UserId AND IsRead = 0",
            new { UserId = userId }, ct);
}
