using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/todos")]
public sealed class TodosController : ApiControllerBase
{
    private readonly ITodoRepository _todos;
    public TodosController(ITodoRepository todos) => _todos = todos;

    [HttpGet]
    public async Task<IActionResult> GetMine([FromQuery] string? status, [FromQuery] DateTime? dueDate, CancellationToken ct) =>
        Ok(await _todos.GetByUserAsync(CurrentUserId, status, dueDate, ct));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTodoRequest request, [FromServices] IValidator<CreateTodoRequest> validator, CancellationToken ct)
    {
        await ValidateAsync(validator, request, ct);
        var id = await _todos.CreateAsync(new TodoItem
        {
            UserId = CurrentUserId, Title = request.Title.Trim(), Priority = request.Priority, Status = "Pending", DueDate = request.DueDate
        }, ct);
        return Ok(new { todoId = id });
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateTodoStatusRequest request, CancellationToken ct)
    {
        var item = await _todos.GetByIdAsync(id, ct) ?? throw new NotFoundException("Todo", id);
        if (item.UserId != CurrentUserId) throw new ForbiddenDomainException("You can only modify your own to-dos.");
        await _todos.UpdateStatusAsync(id, request.Status, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var item = await _todos.GetByIdAsync(id, ct) ?? throw new NotFoundException("Todo", id);
        if (item.UserId != CurrentUserId) throw new ForbiddenDomainException("You can only delete your own to-dos.");
        await _todos.DeleteAsync(id, ct);
        return NoContent();
    }
}
