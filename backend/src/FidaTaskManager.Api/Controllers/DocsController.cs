using FidaTaskManager.Application.DTOs.ClickUp;
using FidaTaskManager.Application.Services;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/docs")]
public sealed class DocsController : ApiControllerBase
{
    private readonly IWorkspacePowerRepository _power;
    private readonly IProjectService _projects;
    private readonly IHtmlSanitizerService _sanitizer;

    public DocsController(IWorkspacePowerRepository power, IProjectService projects, IHtmlSanitizerService sanitizer)
    {
        _power = power;
        _projects = projects;
        _sanitizer = sanitizer;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? taskId, CancellationToken ct)
    {
        if (taskId.HasValue)
            await _projects.EnsureCanAccessProjectAsync(taskId.Value, CurrentUserId, CurrentUserRole, ct);

        return Ok(await _power.GetDocsAsync(taskId, CurrentUserId, CurrentUserRole, ct));
    }

    [HttpPost]
    public async Task<IActionResult> Save([FromBody] SaveProjectDocRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            throw new ValidationDomainException("Document title is required.");

        var docId = await _power.SaveDocAsync(new ProjectDoc
        {
            DocId = request.DocId ?? 0,
            TaskId = request.TaskId,
            Title = request.Title.Trim(),
            ContentHtml = _sanitizer.Sanitize(request.ContentHtml) ?? string.Empty,
            UpdatedBy = CurrentUserId
        }, ct);

        return Ok(new { docId });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _power.DeleteDocAsync(id, ct);
        return NoContent();
    }
}
