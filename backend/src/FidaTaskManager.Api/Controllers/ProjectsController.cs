using FidaTaskManager.Api.Security;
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
    public async Task<IActionResult> GetSummary([FromQuery] bool includeHidden = false, CancellationToken ct = default) =>
        Ok(await _projects.GetDashboardSummaryAsync(includeHidden && IsAdmin, CurrentUserId, CurrentUserRole, ct));

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] int? clientId,
        [FromQuery] string? search,
        [FromQuery] int? statusId,
        [FromQuery] int? taskMasterId,
        [FromQuery] bool includeHidden = false,
        CancellationToken ct = default) =>
        Ok(await _projects.GetProjectsAsync(clientId, search, statusId, taskMasterId, includeHidden && IsAdmin, CurrentUserId, CurrentUserRole, ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        await _projects.EnsureCanAccessProjectAsync(id, CurrentUserId, CurrentUserRole, ct);
        return Ok(await _projects.GetByIdAsync(id, ct));
    }

    [HttpGet("{id:int}/access")]
    public async Task<IActionResult> GetAccess(int id, CancellationToken ct) =>
        Ok(await _projects.EnsureCanAccessProjectAsync(id, CurrentUserId, CurrentUserRole, ct));

    [HttpGet("{id:int}/hierarchy")]
    public async Task<IActionResult> GetHierarchy(int id, CancellationToken ct)
    {
        await _projects.EnsureCanAccessProjectAsync(id, CurrentUserId, CurrentUserRole, ct);
        return Ok(await _projects.GetHierarchyAsync(id, ct));
    }

    [HttpPut("{id:int}/hierarchy")]
    public async Task<IActionResult> UpsertHierarchy(int id, [FromBody] UpsertProjectHierarchyRequest request, CancellationToken ct)
    {
        await _projects.UpsertHierarchyAsync(id, request, CurrentUserId, CurrentUserRole, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}/hierarchy/{userId:int}")]
    public async Task<IActionResult> DeleteHierarchy(int id, int userId, CancellationToken ct)
    {
        await _projects.DeleteHierarchyAsync(id, userId, CurrentUserId, CurrentUserRole, ct);
        return NoContent();
    }

    [HttpPost]
    [RequirePermission("projects.create")]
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
    [RequirePermission("projects.edit")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateProjectRequest request, CancellationToken ct)
    {
        await _projects.UpdateAsync(id, request, CurrentUserId, CurrentUserRole, ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/company-signoff")]
    [RequirePermission("projects.signoff")]
    public async Task<IActionResult> UpdateSignOff(int id, [FromBody] CompanySignOffRequest request, CancellationToken ct)
    {
        await _projects.UpdateCompanySignOffAsync(id, request, CurrentUserId, ct);
        return Ok(new { message = "Company comment and FIDA success status updated." });
    }

    [HttpDelete("{id:int}")]
    [RequirePermission("projects.delete")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _projects.DeleteAsync(id, CurrentUserId, CurrentUserRole, ct);
        return NoContent();
    }

    [HttpGet("{id:int}/gantt")]
    public async Task<IActionResult> GetGantt(int id, CancellationToken ct)
    {
        await _projects.EnsureCanAccessProjectAsync(id, CurrentUserId, CurrentUserRole, ct);
        return Ok(await _gantt.BuildGanttWithCriticalPathAsync(id, ct));
    }

    [HttpGet("{id:int}/export")]
    public async Task<IActionResult> ExportExcel(int id, CancellationToken ct)
    {
        await _projects.EnsureCanAccessProjectAsync(id, CurrentUserId, CurrentUserRole, ct);
        var bytes = await _projects.ExportSubTasksExcelAsync(id, ct);
        return File(bytes, "text/csv; charset=utf-8", $"project-{id}-subtasks.csv");
    }
}
