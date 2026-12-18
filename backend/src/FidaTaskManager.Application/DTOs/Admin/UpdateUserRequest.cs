namespace FidaTaskManager.Application.DTOs;

public sealed record UpdateUserRequest(string FullName, string Email, string RoleName);
