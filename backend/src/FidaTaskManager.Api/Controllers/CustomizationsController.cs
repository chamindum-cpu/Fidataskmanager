using FidaTaskManager.Application.DTOs.ClickUp;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/customizations")]
public sealed class CustomizationsController : ApiControllerBase
{
    private readonly ICustomizationRepository _customizations;

    public CustomizationsController(ICustomizationRepository customizations)
    {
        _customizations = customizations;
    }

    [HttpGet("statuses")]
    public async Task<IActionResult> GetStatuses([FromQuery] int? taskId, CancellationToken ct) =>
        Ok(await _customizations.GetCustomStatusesAsync(taskId, ct));

    [HttpPost("statuses")]
    public async Task<IActionResult> CreateStatus([FromBody] CreateCustomStatusRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.StatusName))
            throw new ValidationDomainException("Status name is required.");

        var id = await _customizations.CreateCustomStatusAsync(new CustomStatusItem
        {
            TaskId = request.TaskId,
            StatusName = request.StatusName.Trim(),
            ColorHex = string.IsNullOrWhiteSpace(request.ColorHex) ? "#18A5DD" : request.ColorHex.Trim(),
            MappedStatusId = Math.Clamp(request.MappedStatusId, 1, 4),
            SortOrder = request.SortOrder
        }, ct);

        return Ok(new { customStatusId = id });
    }

    [HttpDelete("statuses/{id:int}")]
    public async Task<IActionResult> DeleteStatus(int id, CancellationToken ct)
    {
        await _customizations.DeleteCustomStatusAsync(id, ct);
        return NoContent();
    }

    [HttpGet("fields")]
    public async Task<IActionResult> GetFieldDefinitions([FromQuery] string? entityType, CancellationToken ct) =>
        Ok(await _customizations.GetCustomFieldDefinitionsAsync(entityType, ct));

    [HttpPost("fields")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> CreateFieldDefinition([FromBody] CreateCustomFieldRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.FieldName))
            throw new ValidationDomainException("Custom field name is required.");

        var id = await _customizations.CreateCustomFieldDefinitionAsync(new CustomFieldDefinition
        {
            EntityType = string.IsNullOrWhiteSpace(request.EntityType) ? "SubTask" : request.EntityType.Trim(),
            FieldName = request.FieldName.Trim(),
            FieldType = string.IsNullOrWhiteSpace(request.FieldType) ? "text" : request.FieldType.Trim(),
            OptionsJson = request.OptionsJson
        }, ct);

        return Ok(new { fieldId = id });
    }

    [HttpDelete("fields/{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> DeleteFieldDefinition(int id, CancellationToken ct)
    {
        await _customizations.DeleteCustomFieldDefinitionAsync(id, ct);
        return NoContent();
    }

    [HttpGet("fields/values")]
    public async Task<IActionResult> GetFieldValues([FromQuery] string entityType, [FromQuery] int entityId, CancellationToken ct) =>
        Ok(await _customizations.GetCustomFieldValuesAsync(string.IsNullOrWhiteSpace(entityType) ? "SubTask" : entityType, entityId, ct));

    [HttpPut("fields/values")]
    public async Task<IActionResult> SetFieldValue([FromBody] SetCustomFieldValueRequest request, CancellationToken ct)
    {
        await _customizations.SetCustomFieldValueAsync(
            request.FieldId,
            string.IsNullOrWhiteSpace(request.EntityType) ? "SubTask" : request.EntityType.Trim(),
            request.EntityId,
            request.FieldValue,
            ct);
        return NoContent();
    }

    [HttpGet("favorites")]
    public async Task<IActionResult> GetFavorites(CancellationToken ct) =>
        Ok(await _customizations.GetUserFavoritesAsync(CurrentUserId, ct));

    [HttpPost("favorites")]
    public async Task<IActionResult> AddFavorite([FromBody] AddFavoriteRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Label))
            throw new ValidationDomainException("Favorite label is required.");

        var id = await _customizations.AddUserFavoriteAsync(new UserFavoriteItem
        {
            UserId = CurrentUserId,
            ItemType = string.IsNullOrWhiteSpace(request.ItemType) ? "Project" : request.ItemType.Trim(),
            TaskId = request.TaskId,
            Label = request.Label.Trim(),
            ViewQueryJson = request.ViewQueryJson
        }, ct);

        return Ok(new { favoriteId = id });
    }

    [HttpDelete("favorites/{id:int}")]
    public async Task<IActionResult> DeleteFavorite(int id, CancellationToken ct)
    {
        await _customizations.DeleteUserFavoriteAsync(id, CurrentUserId, ct);
        return NoContent();
    }
}
