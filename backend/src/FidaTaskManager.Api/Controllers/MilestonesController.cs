using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/milestones")]
public sealed class MilestonesController : ApiControllerBase
{
    private readonly IMilestoneRepository _milestones;
    public MilestonesController(IMilestoneRepository milestones) => _milestones = milestones;

    [HttpGet("project/{taskId:int}")]
    public async Task<IActionResult> GetByProject(int taskId, CancellationToken ct) => Ok(await _milestones.GetByTaskIdAsync(taskId, ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Create([FromBody] CreateMilestoneRequest request, CancellationToken ct)
    {
        var id = await _milestones.CreateAsync(new Milestone
        {
            TaskId = request.TaskId, SubTaskId = request.SubTaskId, Title = request.Title.Trim(),
            Description = request.Description, DueDate = request.DueDate, CreatedBy = CurrentUserId
        }, ct);
        return Ok(new { milestoneId = id });
    }

    [HttpPatch("{id:int}/toggle")]
    public async Task<IActionResult> Toggle(int id, [FromQuery] bool completed, CancellationToken ct)
    {
        await _milestones.ToggleCompleteAsync(id, completed, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _milestones.DeleteAsync(id, ct);
        return NoContent();
    }
}
