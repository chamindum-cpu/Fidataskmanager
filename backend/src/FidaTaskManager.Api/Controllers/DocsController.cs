using FidaTaskManager.Application.DTOs.ClickUp;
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
    private readonly IHtmlSanitizerService _sanitizer;

    public DocsController(IWorkspacePowerRepository power, IHtmlSanitizerService sanitizer)
    {
        _power = power;
        _sanitizer = sanitizer;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? taskId, CancellationToken ct) =>
        Ok(await _power.GetDocsAsync(taskId, ct));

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
