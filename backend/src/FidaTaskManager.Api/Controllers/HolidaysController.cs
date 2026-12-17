using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/holidays")]
public sealed class HolidaysController : ApiControllerBase
{
    private readonly IHolidayRepository _holidays;
    public HolidaysController(IHolidayRepository holidays) => _holidays = holidays;

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) => Ok(await _holidays.GetAllAsync(ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> Create([FromBody] CreateHolidayRequest request, CancellationToken ct)
    {
        var id = await _holidays.CreateAsync(new Holiday
        {
            Name = request.Name.Trim(), HolidayDate = request.HolidayDate.Date, IsRecurring = request.IsRecurring
        }, ct);
        return Ok(new { holidayId = id });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _holidays.DeleteAsync(id, ct);
        return NoContent();
    }
}
