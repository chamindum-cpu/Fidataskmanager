using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class SubTaskRepository : TenantRepositoryBase, ISubTaskRepository
{
    public SubTaskRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<SubTask>> GetByTaskIdAsync(int taskId, CancellationToken ct = default) =>
        QuerySpAsync<SubTask>("dbo.usp_FidaTM_SubTask_GetByTaskId", new { TaskId = taskId }, ct);

    public Task<IReadOnlyList<SubTask>> GetByAssigneeAsync(int userId, CancellationToken ct = default) =>
        QuerySpAsync<SubTask>("dbo.usp_FidaTM_SubTask_GetByAssignee", new { UserId = userId }, ct);

    public Task<IReadOnlyList<SubTask>> GetRecentProgressAsync(int page, int pageSize, int? viewerUserId = null, string? viewerRole = null, CancellationToken ct = default) =>
        QuerySpAsync<SubTask>("dbo.usp_FidaTM_SubTask_GetRecentProgress", new { Page = page, PageSize = pageSize, ViewerUserId = viewerUserId, ViewerRole = viewerRole }, ct);

    public Task<SubTask?> GetByIdAsync(int subTaskId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<SubTask>("dbo.usp_FidaTM_SubTask_GetById", new { SubTaskId = subTaskId }, ct);

    public Task<int> CreateAsync(SubTask st, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_SubTask_Create", new
        {
            st.TaskId, st.ParentSubTaskId, st.SubTaskName, st.PriorityId, st.DeveloperPriorityId,
            st.StatusId, st.UnitId, st.IsBudgeted, st.BudgetValue, st.AchievedValue, st.WeightageValue,
            st.CompletionPercentage, st.IsComplete, st.StartDate, st.EndDate, st.ActualStartDate,
            st.ActualEndDate, st.Description, st.RichDescription, st.ImageUrl
        }, ct);

    public Task UpdateAsync(SubTask st, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_SubTask_Update", new
        {
            st.SubTaskId, st.SubTaskName, st.PriorityId, st.DeveloperPriorityId, st.StatusId, st.UnitId,
            st.IsBudgeted, st.BudgetValue, st.AchievedValue, st.WeightageValue, st.CompletionPercentage,
            st.IsComplete, st.StartDate, st.EndDate, st.ActualStartDate, st.ActualEndDate,
            st.Description, st.RichDescription, st.ImageUrl
        }, ct);

    public Task UpdateProgressAsync(int subTaskId, int percentage, bool isComplete, int statusId, DateTime? actualStart, DateTime? actualEnd, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_SubTask_UpdateProgress", new
        {
            SubTaskId = subTaskId, Percentage = percentage, IsComplete = isComplete,
            StatusId = statusId, ActualStart = actualStart, ActualEnd = actualEnd
        }, ct);

    public Task UpdateScheduleAsync(int subTaskId, DateTime startDate, DateTime endDate, DateTime? actualStartDate, DateTime? actualEndDate, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_SubTask_UpdateSchedule", new
        {
            SubTaskId = subTaskId, StartDate = startDate, EndDate = endDate,
            ActualStartDate = actualStartDate, ActualEndDate = actualEndDate
        }, ct);

    public Task ReorderAsync(int subTaskId, int newSortOrder, CancellationToken ct = default) =>
        ExecuteSpAsync("pm.usp_SubTask_Reorder", new { SubTaskId = subTaskId, SortOrder = newSortOrder }, ct);

    public Task SoftDeleteAsync(int subTaskId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_SubTask_Delete", new { SubTaskId = subTaskId }, ct);

    public Task<IReadOnlyList<User>> GetAssigneesAsync(int subTaskId, CancellationToken ct = default) =>
        QuerySpAsync<User>("dbo.usp_FidaTM_SubTask_GetAssignees", new { SubTaskId = subTaskId }, ct);

    public Task ReplaceAssigneesAsync(int subTaskId, IReadOnlyCollection<int> userIds, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_SubTask_ReplaceAssignees", new
        {
            SubTaskId = subTaskId,
            UserIdsCsv = string.Join(',', userIds.Distinct())
        }, ct);

    public Task<IReadOnlyList<SubTaskDependency>> GetDependenciesByTaskIdAsync(int taskId, CancellationToken ct = default) =>
        QuerySpAsync<SubTaskDependency>("dbo.usp_FidaTM_SubTask_GetDependenciesByTaskId", new { TaskId = taskId }, ct);

    public Task ReplaceDependenciesAsync(int subTaskId, IReadOnlyCollection<int> dependsOnIds, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_SubTask_ReplaceDependencies", new
        {
            SubTaskId = subTaskId,
            DepIdsCsv = string.Join(',', dependsOnIds.Where(d => d != subTaskId).Distinct())
        }, ct);
}
