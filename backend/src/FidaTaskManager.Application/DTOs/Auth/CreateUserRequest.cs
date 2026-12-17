namespace FidaTaskManager.Application.DTOs;

public sealed record CreateUserRequest(string Username, string FullName, string Email, string Password, string RoleName);
