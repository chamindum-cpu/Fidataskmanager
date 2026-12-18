using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;

namespace FidaTaskManager.Application.Services;

public sealed class AdminService : IAdminService
{
    private readonly IProjectRepository _projects;
    private readonly IUserRepository _users;
    private readonly IPasswordHasher _hasher;
    private readonly IAuditLogRepository _audit;

    public AdminService(IProjectRepository projects, IUserRepository users, IPasswordHasher hasher, IAuditLogRepository audit)
    {
        _projects = projects;
        _users = users;
        _hasher = hasher;
        _audit = audit;
    }

    public async Task<IReadOnlyList<TaskMatrixRowDto>> GetTaskMatrixAsync(
        DateTime? startDate, DateTime? endDate, int? taskMasterId, int? statusId, int? clientId, CancellationToken ct = default)
    {
        var projects = await _projects.GetAllAsync(clientId, null, statusId, taskMasterId, includeHidden: true, ct: ct);
        var filtered = projects.Where(p => (!startDate.HasValue || p.StartDate >= startDate.Value) && (!endDate.HasValue || p.EndDate <= endDate.Value));

        return filtered
            .GroupBy(p => new { p.TaskMasterId, Name = p.TaskMasterName ?? $"User #{p.TaskMasterId}" })
            .Select(g =>
            {
                var cards = g.ToList();
                MatrixProjectCardDto Map(ProjectTask p) => new(p.TaskId, p.TaskName, p.StatusName ?? "Todo", p.StartDate, p.EndDate, p.ClientName);
                return new TaskMatrixRowDto(
                    g.Key.TaskMasterId, g.Key.Name, cards.Any(c => c.StatusId == 2) ? "On track" : "Idle",
                    cards.Where(c => c.PriorityId == 3).Select(Map).ToList(),
                    cards.Where(c => c.PriorityId == 2).Select(Map).ToList(),
                    cards.Where(c => c.PriorityId == 1).Select(Map).ToList());
            })
            .OrderBy(r => r.TaskMasterName)
            .ToList();
    }

    public async Task<IReadOnlyList<UserSummaryDto>> GetUsersAsync(CancellationToken ct = default)
    {
        var all = await _users.GetAllAsync(ct);
        return all.Select(u => new UserSummaryDto(u.UserId, u.Username, u.FullName, u.Email, u.RoleName, u.AvatarUrl, u.ThemePreference, u.IsActive)).ToList();
    }

    public async Task<int> CreateUserAsync(CreateUserRequest request, int currentAdminId, CancellationToken ct = default)
    {
        var existing = await _users.GetByUsernameOrEmailAsync(request.Username, ct);
        if (existing is not null)
            throw new ConflictDomainException($"Username '{request.Username}' already exists.");

        var id = await _users.CreateAsync(new User
        {
            Username = request.Username.Trim(),
            FullName = request.FullName.Trim(),
            Email = request.Email.Trim(),
            PasswordHash = _hasher.Hash(request.Password),
            RoleName = request.RoleName,
            IsActive = true
        }, ct);

        await _audit.WriteAsync(new AuditLog { UserId = currentAdminId, Action = "CREATE_USER", EntityType = "User", EntityId = id.ToString() }, ct);
        return id;
    }

    public async Task UpdateUserAsync(int userId, UpdateUserRequest request, int currentAdminId, CancellationToken ct = default)
    {
        var existing = await _users.GetByIdAsync(userId, ct) ?? throw new NotFoundException("User", userId);
        existing.FullName = request.FullName.Trim();
        existing.Email = request.Email.Trim();
        existing.RoleName = string.IsNullOrWhiteSpace(request.RoleName) ? existing.RoleName : request.RoleName.Trim();
        await _users.UpdateAsync(existing, ct);
        await _audit.WriteAsync(new AuditLog { UserId = currentAdminId, Action = "UPDATE_USER", EntityType = "User", EntityId = userId.ToString() }, ct);
    }

    public async Task SetUserActiveAsync(int userId, bool isActive, int currentAdminId, CancellationToken ct = default)
    {
        _ = await _users.GetByIdAsync(userId, ct) ?? throw new NotFoundException("User", userId);
        await _users.SetActiveAsync(userId, isActive, currentAdminId, ct);
        if (!isActive)
            await _users.RevokeAllUserTokensAsync(userId, ct);

        await _audit.WriteAsync(new AuditLog
        {
            UserId = currentAdminId,
            Action = isActive ? "ACTIVATE_USER" : "DEACTIVATE_USER",
            EntityType = "User",
            EntityId = userId.ToString()
        }, ct);
    }

    public Task<IReadOnlyList<AuditLog>> GetAuditLogsAsync(int take = 100, CancellationToken ct = default) => _audit.GetRecentAsync(take, ct);
}
