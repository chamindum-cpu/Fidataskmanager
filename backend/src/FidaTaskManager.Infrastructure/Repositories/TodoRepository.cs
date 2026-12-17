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
        QueryAsync<TodoItem>("""
            SELECT id AS TodoId, userId AS UserId, title AS Title, COALESCE(priority, 'Medium') AS Priority,
                   COALESCE(status, 'Pending') AS Status, dueDate AS DueDate,
                   COALESCE(createdAt, GETUTCDATE()) AS CreatedAt, COALESCE(updatedAt, GETUTCDATE()) AS UpdatedAt
            FROM dbo.Todos
            WHERE userId = @UserId AND COALESCE(isDeleted, 0) = 0
              AND (@Status IS NULL OR LOWER(status) = LOWER(@Status))
              AND (@DueDate IS NULL OR CAST(dueDate AS DATE) = CAST(@DueDate AS DATE))
            ORDER BY createdAt DESC
            """, new { UserId = userId, Status = string.IsNullOrWhiteSpace(status) ? null : status, DueDate = dueDate }, ct);

    public Task<TodoItem?> GetByIdAsync(int todoId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<TodoItem>(
            "SELECT id AS TodoId, userId AS UserId, title AS Title, priority AS Priority, status AS Status, dueDate AS DueDate FROM dbo.Todos WHERE id = @TodoId AND COALESCE(isDeleted, 0) = 0",
            new { TodoId = todoId }, ct);

    public Task<int> CreateAsync(TodoItem todo, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.Todos (userId, title, priority, status, dueDate, createdAt, updatedAt, isDeleted)
            OUTPUT INSERTED.id
            VALUES (@UserId, @Title, @Priority, @Status, @DueDate, GETUTCDATE(), GETUTCDATE(), 0)
            """, todo, ct);

    public Task UpdateStatusAsync(int todoId, string status, CancellationToken ct = default) =>
        ExecuteAsync("UPDATE dbo.Todos SET status = @Status, updatedAt = GETUTCDATE() WHERE id = @TodoId",
            new { TodoId = todoId, Status = status }, ct);

    public Task DeleteAsync(int todoId, CancellationToken ct = default) =>
        ExecuteAsync("UPDATE dbo.Todos SET isDeleted = 1, updatedAt = GETUTCDATE() WHERE id = @TodoId", new { TodoId = todoId }, ct);
}
