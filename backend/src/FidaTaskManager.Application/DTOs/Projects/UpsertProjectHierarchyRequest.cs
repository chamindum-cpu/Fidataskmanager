namespace FidaTaskManager.Application.DTOs;

public sealed record UpsertProjectHierarchyRequest(int UserId, int HierarchyLevel, string RoleTitle, bool CanManageGantt);
