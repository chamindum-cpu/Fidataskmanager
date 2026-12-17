namespace FidaTaskManager.Application.DTOs;

public sealed record CreateTodoRequest(string Title, string Priority, DateTime? DueDate);
