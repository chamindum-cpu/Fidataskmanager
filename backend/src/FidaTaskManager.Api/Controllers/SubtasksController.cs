using FidaTaskManager.Api.Security;
using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Application.Services;
using FidaTaskManager.Domain.Interfaces;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/subtasks")]
public sealed class SubtasksController : ApiControllerBase
{
    private readonly ISubTaskService _subTasks;
    private readonly ISubTaskRepository _subTaskRepo;
    private readonly IProjectService _projects;

    public SubtasksController(ISubTaskService subTasks, ISubTaskRepository subTaskRepo, IProjectService projects)
    {
        _subTasks = subTasks;
        _subTaskRepo = subTaskRepo;
        _projects = projects;
    }

    [HttpGet("by-project/{taskId:int}")]
    public async Task<IActionResult> GetByProject(int taskId, CancellationToken ct)
    {
        await _projects.EnsureCanAccessProjectAsync(taskId, CurrentUserId, CurrentUserRole, ct);
        return Ok(await _subTasks.GetByTaskIdAsync(taskId, ct));
    }

    [HttpGet("my")]
    public async Task<IActionResult> GetMySubTasks(CancellationToken ct) =>
        Ok(await _subTasks.GetMySubTasksAsync(CurrentUserId, ct));

    [HttpGet("recent-progress")]
    public async Task<IActionResult> GetRecentProgress([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await _subTasks.GetRecentProgressAsync(page, pageSize, CurrentUserId, CurrentUserRole, ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var st = await _subTasks.GetByIdAsync(id, ct);
        await _projects.EnsureCanAccessProjectAsync(st.TaskId, CurrentUserId, CurrentUserRole, ct);
        return Ok(st);
    }

    [HttpGet("{id:int}/assignees")]
    public async Task<IActionResult> GetAssignees(int id, CancellationToken ct)
    {
        var st = await _subTasks.GetByIdAsync(id, ct);
        await _projects.EnsureCanAccessProjectAsync(st.TaskId, CurrentUserId, CurrentUserRole, ct);
        return Ok(await _subTaskRepo.GetAssigneesAsync(id, ct));
    }

    [HttpPost]
    [RequirePermission("subtasks.create")]
    public async Task<IActionResult> Create(
        [FromBody] CreateSubTaskRequest request,
        [FromServices] IValidator<CreateSubTaskRequest> validator,
        CancellationToken ct)
    {
        await ValidateAsync(validator, request, ct);
        var id = await _subTasks.CreateAsync(request, CurrentUserId, ct);
        return CreatedAtAction(nameof(GetById), new { id }, new { subTaskId = id });
    }

    [HttpPut("{id:int}")]
    [RequirePermission("subtasks.edit")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateSubTaskRequest request, CancellationToken ct)
    {
        await _subTasks.UpdateAsync(id, request, CurrentUserId, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/progress")]
    [RequirePermission("subtasks.progress")]
    public async Task<IActionResult> UpdateProgress(int id, [FromBody] UpdateProgressRequest request, CancellationToken ct)
    {
        await _subTasks.UpdateProgressAsync(id, request.CompletionPercentage, CurrentUserId, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/schedule")]
    [RequirePermission("gantt.edit_schedule")]
    public async Task<IActionResult> UpdateSchedule(int id, [FromBody] UpdateSubTaskScheduleRequest request, CancellationToken ct)
    {
        await _subTasks.UpdateScheduleAsync(id, request, ct);
        return NoContent();
    }

    [HttpPut("{id:int}/assignees")]
    [RequirePermission("subtasks.assign")]
    public async Task<IActionResult> ReplaceAssignees(int id, [FromBody] ReplaceIdsRequest request, CancellationToken ct)
    {
        await _subTasks.ReplaceAssigneesAsync(id, request.Ids, CurrentUserId, ct);
        return NoContent();
    }

    [HttpPut("{id:int}/dependencies")]
    [RequirePermission("gantt.dependencies")]
    public async Task<IActionResult> ReplaceDependencies(int id, [FromBody] ReplaceIdsRequest request, CancellationToken ct)
    {
        await _subTasks.ReplaceDependenciesAsync(id, request.Ids, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/reorder")]
    public async Task<IActionResult> Reorder(int id, [FromBody] ReorderRequest request, CancellationToken ct)
    {
        var st = await _subTasks.GetByIdAsync(id, ct);
        var access = await _projects.EnsureCanAccessProjectAsync(st.TaskId, CurrentUserId, CurrentUserRole, ct);
        if (!IsAdmin && !access.IsOwner && !access.CanManageGantt)
            return Forbid();

        await _subTasks.ReorderAsync(id, request.SortOrder, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [RequirePermission("subtasks.delete")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _subTasks.DeleteAsync(id, ct);
        return NoContent();
    }
}
