using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface ICustomizationRepository
{
    Task<IReadOnlyList<CustomStatusItem>> GetCustomStatusesAsync(int? taskId, CancellationToken ct = default);
    Task<int> CreateCustomStatusAsync(CustomStatusItem item, CancellationToken ct = default);
    Task DeleteCustomStatusAsync(int customStatusId, CancellationToken ct = default);

    Task<IReadOnlyList<CustomFieldDefinition>> GetCustomFieldDefinitionsAsync(string? entityType, CancellationToken ct = default);
    Task<int> CreateCustomFieldDefinitionAsync(CustomFieldDefinition definition, CancellationToken ct = default);
    Task DeleteCustomFieldDefinitionAsync(int fieldId, CancellationToken ct = default);
    Task<IReadOnlyList<CustomFieldValueItem>> GetCustomFieldValuesAsync(string entityType, int entityId, CancellationToken ct = default);
    Task SetCustomFieldValueAsync(int fieldId, string entityType, int entityId, string? fieldValue, CancellationToken ct = default);

    Task<IReadOnlyList<UserFavoriteItem>> GetUserFavoritesAsync(int userId, CancellationToken ct = default);
    Task<int> AddUserFavoriteAsync(UserFavoriteItem item, CancellationToken ct = default);
    Task DeleteUserFavoriteAsync(int favoriteId, int userId, CancellationToken ct = default);
}
