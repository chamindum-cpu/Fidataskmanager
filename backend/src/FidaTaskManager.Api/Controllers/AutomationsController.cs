using FidaTaskManager.Application.DTOs.ClickUp;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize(Roles = "SuperAdmin,Admin")]
[Route("api/v1/automations")]
public sealed class AutomationsController : ApiControllerBase
{
    private readonly IWorkspacePowerRepository _power;

    public AutomationsController(IWorkspacePowerRepository power)
    {
        _power = power;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) =>
        Ok(await _power.GetAutomationRulesAsync(ct));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateAutomationRuleRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.RuleName))
            throw new ValidationDomainException("Automation rule name is required.");

        var id = await _power.CreateAutomationRuleAsync(new AutomationRule
        {
            RuleName = request.RuleName.Trim(),
            TriggerType = request.TriggerType.Trim(),
            ActionType = request.ActionType.Trim(),
            ActionConfigJson = request.ActionConfigJson,
            CreatedBy = CurrentUserId
        }, ct);

        return Ok(new { ruleId = id });
    }

    [HttpPatch("{id:int}/toggle")]
    public async Task<IActionResult> Toggle(int id, [FromBody] ToggleAutomationRuleRequest request, CancellationToken ct)
    {
        await _power.ToggleAutomationRuleAsync(id, request.IsActive, ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _power.DeleteAutomationRuleAsync(id, ct);
        return NoContent();
    }
}
