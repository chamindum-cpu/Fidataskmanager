using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/worklogs")]
public sealed class WorklogsController : ApiControllerBase
{
    private readonly IWorkLogService _workLogs;
    public WorklogsController(IWorkLogService workLogs) => _workLogs = workLogs;

    [HttpGet("subtask/{subTaskId:int}")]
    public async Task<IActionResult> GetBySubTask(int subTaskId, CancellationToken ct) => Ok(await _workLogs.GetBySubTaskAsync(subTaskId, ct));

    [HttpPost("subtask/{subTaskId:int}/start")]
    public async Task<IActionResult> Start(int subTaskId, CancellationToken ct) =>
        Ok(new { workLogId = await _workLogs.StartTimerAsync(subTaskId, CurrentUserId, ct), startedAtUtc = DateTime.UtcNow });

    [HttpPost("subtask/{subTaskId:int}/stop")]
    public async Task<IActionResult> Stop(int subTaskId, [FromBody] StopTimerRequest? request, CancellationToken ct)
    {
        await _workLogs.StopTimerAsync(subTaskId, CurrentUserId, request?.Notes, ct);
        return NoContent();
    }

    [HttpPut("{workLogId:int}")]
    public async Task<IActionResult> Update(int workLogId, [FromBody] UpdateWorkLogRequest request, CancellationToken ct)
    {
        await _workLogs.UpdateLogAsync(workLogId, request, CurrentUserId, CurrentUserRole, ct);
        return NoContent();
    }
}
