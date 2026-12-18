using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

/// <summary>
/// 100% Stored-Procedure repository for Custom Statuses, Custom Fields &amp; Values,
/// and User Favorites / Saved Filter Views.
/// </summary>
public sealed class CustomizationRepository : TenantRepositoryBase, ICustomizationRepository
{
    public CustomizationRepository(ITenantConnectionFactory connectionFactory, IOptions<DatabaseOptions> options)
        : base(connectionFactory, options) { }

    public Task<IReadOnlyList<CustomStatusItem>> GetCustomStatusesAsync(int? taskId, CancellationToken ct = default) =>
        QuerySpAsync<CustomStatusItem>("pm.usp_CustomStatus_GetByTask", new { TaskId = taskId }, ct);

    public Task<int> CreateCustomStatusAsync(CustomStatusItem item, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("pm.usp_CustomStatus_Create", new
        {
            item.TaskId,
            item.StatusName,
            item.ColorHex,
            item.MappedStatusId,
            item.SortOrder
        }, ct);

    public Task DeleteCustomStatusAsync(int customStatusId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_CustomStatus_Delete", new { CustomStatusId = customStatusId }, ct);

    public Task<IReadOnlyList<CustomFieldDefinition>> GetCustomFieldDefinitionsAsync(string? entityType, CancellationToken ct = default) =>
        QuerySpAsync<CustomFieldDefinition>("pm.usp_CustomField_GetDefinitions", new { EntityType = entityType }, ct);

    public Task<int> CreateCustomFieldDefinitionAsync(CustomFieldDefinition definition, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("pm.usp_CustomField_CreateDefinition", new
        {
            definition.EntityType,
            definition.FieldName,
            definition.FieldType,
            definition.OptionsJson
        }, ct);

    public Task DeleteCustomFieldDefinitionAsync(int fieldId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_CustomField_DeleteDefinition", new { FieldId = fieldId }, ct);

    public Task<IReadOnlyList<CustomFieldValueItem>> GetCustomFieldValuesAsync(string entityType, int entityId, CancellationToken ct = default) =>
        QuerySpAsync<CustomFieldValueItem>("pm.usp_CustomField_GetValues", new { EntityType = entityType, EntityId = entityId }, ct);

    public Task SetCustomFieldValueAsync(int fieldId, string entityType, int entityId, string? fieldValue, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_CustomField_SetValue", new
        {
            FieldId = fieldId,
            EntityType = entityType,
            EntityId = entityId,
            FieldValue = fieldValue
        }, ct);

    public Task<IReadOnlyList<UserFavoriteItem>> GetUserFavoritesAsync(int userId, CancellationToken ct = default) =>
        QuerySpAsync<UserFavoriteItem>("pm.usp_Favorite_GetByUser", new { UserId = userId }, ct);

    public Task<int> AddUserFavoriteAsync(UserFavoriteItem item, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("pm.usp_Favorite_Add", new
        {
            item.UserId,
            item.ItemType,
            item.TaskId,
            item.Label,
            item.ViewQueryJson
        }, ct);

    public Task DeleteUserFavoriteAsync(int favoriteId, int userId, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_Favorite_Delete", new { FavoriteId = favoriteId, UserId = userId }, ct);
}
