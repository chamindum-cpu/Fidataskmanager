using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class CommentRepository : TenantRepositoryBase, ICommentRepository
{
    public CommentRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<TaskComment>> GetByTaskOrSubTaskAsync(int? taskId, int? subTaskId, CancellationToken ct = default) =>
        QueryAsync<TaskComment>("""
            SELECT c.CommentId, c.SubTaskId, c.UserId, u.UserRegName AS AuthorName,
                   c.Comment AS BodyHtml, c.ImageUrls AS AttachmentsJson, c.CreatedDate AS CreatedAt
            FROM dbo.SubTask_Comments c
            LEFT JOIN dbo.UserReg u ON u.UserRegId = c.UserId
            WHERE COALESCE(c.IsActive, 1) = 1 AND (@SubTaskId IS NULL OR c.SubTaskId = @SubTaskId)
            ORDER BY c.CreatedDate DESC
            """, new { SubTaskId = subTaskId }, ct);

    public Task<int> CreateAsync(TaskComment comment, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.SubTask_Comments (SubTaskId, UserId, Comment, ImageUrls, CreatedDate, UpdatedDate, IsActive)
            OUTPUT INSERTED.CommentId
            VALUES (@SubTaskId, @UserId, @BodyHtml, @AttachmentsJson, SYSUTCDATETIME(), SYSUTCDATETIME(), 1)
            """, comment, ct);
}
