using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Application.Services;

public interface IAdminService
{
    Task<IReadOnlyList<TaskMatrixRowDto>> GetTaskMatrixAsync(DateTime? startDate, DateTime? endDate, int? taskMasterId, int? statusId, int? clientId, CancellationToken ct = default);
    Task<IReadOnlyList<UserSummaryDto>> GetUsersAsync(CancellationToken ct = default);
    Task<int> CreateUserAsync(CreateUserRequest request, int currentAdminId, CancellationToken ct = default);
    Task UpdateUserAsync(int userId, UpdateUserRequest request, int currentAdminId, CancellationToken ct = default);
    Task SetUserActiveAsync(int userId, bool isActive, int currentAdminId, CancellationToken ct = default);
    Task<IReadOnlyList<AuditLog>> GetAuditLogsAsync(int take = 100, CancellationToken ct = default);
}
