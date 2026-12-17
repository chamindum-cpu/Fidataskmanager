using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ITodoRepository
{
    Task<IReadOnlyList<TodoItem>> GetByUserAsync(int userId, string? status, DateTime? dueDate, CancellationToken ct = default);
    Task<TodoItem?> GetByIdAsync(int todoId, CancellationToken ct = default);
    Task<int> CreateAsync(TodoItem todo, CancellationToken ct = default);
    Task UpdateStatusAsync(int todoId, string status, CancellationToken ct = default);
    Task DeleteAsync(int todoId, CancellationToken ct = default);
}
