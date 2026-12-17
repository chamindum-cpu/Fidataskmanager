using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Application.Services;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/projects")]
public sealed class ProjectsController : ApiControllerBase
{
    private readonly IProjectService _projects;
    private readonly IGanttService _gantt;

    public ProjectsController(IProjectService projects, IGanttService gantt)
    {
        _projects = projects;
        _gantt = gantt;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(CancellationToken ct) =>
        Ok(await _projects.GetDashboardSummaryAsync(IsAdmin, ct));

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] int? clientId,
        [FromQuery] string? search,
        [FromQuery] int? statusId,
        [FromQuery] int? taskMasterId,
        CancellationToken ct) =>
        Ok(await _projects.GetProjectsAsync(clientId, search, statusId, taskMasterId, IsAdmin, ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
        Ok(await _projects.GetByIdAsync(id, ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Create(
        [FromBody] CreateProjectRequest request,
        [FromServices] IValidator<CreateProjectRequest> validator,
        CancellationToken ct)
    {
        await ValidateAsync(validator, request, ct);
        var id = await _projects.CreateAsync(request, CurrentUserId, ct);
        return CreatedAtAction(nameof(GetById), new { id }, new { taskId = id });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateProjectRequest request, CancellationToken ct)
    {
        await _projects.UpdateAsync(id, request, CurrentUserId, CurrentUserRole, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/company-signoff")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster,ClientViewer")]
    public async Task<IActionResult> UpdateSignOff(int id, [FromBody] CompanySignOffRequest request, CancellationToken ct)
    {
        await _projects.UpdateCompanySignOffAsync(id, request, CurrentUserId, ct);
        return Ok(new { message = "Company comment and FIDA success status updated." });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _projects.DeleteAsync(id, CurrentUserId, CurrentUserRole, ct);
        return NoContent();
    }

    [HttpGet("{id:int}/gantt")]
    public async Task<IActionResult> GetGantt(int id, CancellationToken ct) =>
        Ok(await _gantt.BuildGanttWithCriticalPathAsync(id, ct));

    [HttpGet("{id:int}/export")]
    public async Task<IActionResult> ExportExcel(int id, CancellationToken ct)
    {
        var bytes = await _projects.ExportSubTasksExcelAsync(id, ct);
        return File(bytes, "text/csv; charset=utf-8", $"project-{id}-subtasks.csv");
    }
}
