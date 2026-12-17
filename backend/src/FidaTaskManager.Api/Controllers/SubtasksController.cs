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

    public SubtasksController(ISubTaskService subTasks, ISubTaskRepository subTaskRepo)
    {
        _subTasks = subTasks;
        _subTaskRepo = subTaskRepo;
    }

    [HttpGet("by-project/{taskId:int}")]
    public async Task<IActionResult> GetByProject(int taskId, CancellationToken ct) =>
        Ok(await _subTasks.GetByTaskIdAsync(taskId, ct));

    [HttpGet("my")]
    public async Task<IActionResult> GetMySubTasks(CancellationToken ct) =>
        Ok(await _subTasks.GetMySubTasksAsync(CurrentUserId, ct));

    [HttpGet("recent-progress")]
    public async Task<IActionResult> GetRecentProgress([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await _subTasks.GetRecentProgressAsync(page, pageSize, ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
        Ok(await _subTasks.GetByIdAsync(id, ct));

    [HttpGet("{id:int}/assignees")]
    public async Task<IActionResult> GetAssignees(int id, CancellationToken ct) =>
        Ok(await _subTaskRepo.GetAssigneesAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster,Staff")]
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
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster,Staff")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateSubTaskRequest request, CancellationToken ct)
    {
        await _subTasks.UpdateAsync(id, request, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/progress")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster,Staff")]
    public async Task<IActionResult> UpdateProgress(int id, [FromBody] UpdateProgressRequest request, CancellationToken ct)
    {
        await _subTasks.UpdateProgressAsync(id, request.CompletionPercentage, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/schedule")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster,Staff")]
    public async Task<IActionResult> UpdateSchedule(int id, [FromBody] UpdateSubTaskScheduleRequest request, CancellationToken ct)
    {
        await _subTasks.UpdateScheduleAsync(id, request, ct);
        return NoContent();
    }

    [HttpPut("{id:int}/assignees")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> ReplaceAssignees(int id, [FromBody] ReplaceIdsRequest request, CancellationToken ct)
    {
        await _subTasks.ReplaceAssigneesAsync(id, request.Ids, CurrentUserId, ct);
        return NoContent();
    }

    [HttpPut("{id:int}/dependencies")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster,Staff")]
    public async Task<IActionResult> ReplaceDependencies(int id, [FromBody] ReplaceIdsRequest request, CancellationToken ct)
    {
        await _subTasks.ReplaceDependenciesAsync(id, request.Ids, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/reorder")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Reorder(int id, [FromBody] ReorderRequest request, CancellationToken ct)
    {
        await _subTasks.ReorderAsync(id, request.SortOrder, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _subTasks.DeleteAsync(id, ct);
        return NoContent();
    }
}
