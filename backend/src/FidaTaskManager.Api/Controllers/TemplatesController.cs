using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize(Roles = "SuperAdmin,Admin")]
[Route("api/v1/templates")]
public sealed class TemplatesController : ApiControllerBase
{
    private readonly ITemplateRepository _templates;
    public TemplatesController(ITemplateRepository templates) => _templates = templates;

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) => Ok(await _templates.GetAllAsync(ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
        Ok(await _templates.GetByIdAsync(id, ct) ?? throw new NotFoundException("Template", id));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Create([FromBody] CreateTemplateRequest request, CancellationToken ct)
    {
        var id = await _templates.CreateAsync(new ProjectTemplate
        {
            TemplateName = request.TemplateName.Trim(), Section = request.Section.Trim(), TimeRange = request.TimeRange.Trim(),
            Description = request.Description, ExcludedHolidayIdsJson = request.ExcludedHolidayIdsJson,
            StructureJson = request.StructureJson, CreatedBy = CurrentUserId
        }, ct);
        return CreatedAtAction(nameof(GetById), new { id }, new { templateId = id });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Update(int id, [FromBody] CreateTemplateRequest request, CancellationToken ct)
    {
        var existing = await _templates.GetByIdAsync(id, ct) ?? throw new NotFoundException("Template", id);
        existing.TemplateName = request.TemplateName.Trim();
        existing.Section = request.Section.Trim();
        existing.TimeRange = request.TimeRange.Trim();
        existing.Description = request.Description;
        existing.ExcludedHolidayIdsJson = request.ExcludedHolidayIdsJson;
        existing.StructureJson = request.StructureJson;
        await _templates.UpdateAsync(existing, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _templates.DeleteAsync(id, ct);
        return NoContent();
    }
}
