using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Application.Services;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Route("api/v1/tenant")]
public sealed class TenantController : ApiControllerBase
{
    private readonly ITenantService _tenantService;

    public TenantController(ITenantService tenantService) => _tenantService = tenantService;

    [HttpGet("branding/{clientCode}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetBranding(string clientCode, CancellationToken ct)
    {
        var branding = await _tenantService.GetBrandingAsync(clientCode, ct);
        return Ok(branding);
    }

    [HttpGet("list")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetAll(CancellationToken ct) =>
        Ok(await _tenantService.GetAllActiveAsync(ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> Create(
        [FromBody] CreateTenantRequest request,
        [FromServices] IValidator<CreateTenantRequest> validator,
        CancellationToken ct)
    {
        await ValidateAsync(validator, request, ct);
        var id = await _tenantService.CreateTenantAsync(request, ct);
        return CreatedAtAction(nameof(GetBranding), new { clientCode = request.ClientCode }, new { id });
    }
}
