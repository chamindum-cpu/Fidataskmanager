using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class TodoRepository : TenantRepositoryBase, ITodoRepository
{
    public TodoRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<TodoItem>> GetByUserAsync(int userId, string? status, DateTime? dueDate, CancellationToken ct = default) =>
        QuerySpAsync<TodoItem>("dbo.usp_FidaTM_Todo_GetByUser", new
        {
            UserId = userId,
            Status = string.IsNullOrWhiteSpace(status) ? null : status,
            DueDate = dueDate?.Date
        }, ct);

    public Task<TodoItem?> GetByIdAsync(int todoId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<TodoItem>("dbo.usp_FidaTM_Todo_GetById", new { TodoId = todoId }, ct);

    public Task<int> CreateAsync(TodoItem t, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Todo_Create", new { t.UserId, t.Title, t.Priority, t.Status, t.DueDate }, ct);

    public Task UpdateStatusAsync(int todoId, string status, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Todo_UpdateStatus", new { TodoId = todoId, Status = status }, ct);

    public Task DeleteAsync(int todoId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Todo_Delete", new { TodoId = todoId }, ct);
}
