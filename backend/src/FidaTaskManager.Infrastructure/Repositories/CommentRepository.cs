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
        QuerySpAsync<TaskComment>("dbo.usp_FidaTM_Comment_Get", new { SubTaskId = subTaskId }, ct);

    public Task<int> CreateAsync(TaskComment c, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Comment_Create", new { c.SubTaskId, c.UserId, c.BodyHtml, c.AttachmentsJson }, ct);
}
