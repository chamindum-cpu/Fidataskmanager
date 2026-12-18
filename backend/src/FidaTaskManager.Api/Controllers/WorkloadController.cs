using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize(Roles = "SuperAdmin,Admin")]
[Route("api/v1/workload")]
public sealed class WorkloadController : ApiControllerBase
{
    private readonly IWorkspacePowerRepository _power;

    public WorkloadController(IWorkspacePowerRepository power)
    {
        _power = power;
    }

    [HttpGet]
    public async Task<IActionResult> GetSummary(CancellationToken ct) =>
        Ok(await _power.GetWorkloadSummaryAsync(ct));
}
