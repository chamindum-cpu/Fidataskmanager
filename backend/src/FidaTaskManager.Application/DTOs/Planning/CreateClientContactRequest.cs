namespace FidaTaskManager.Application.DTOs;

public sealed record CreateClientContactRequest(string FullName, string Email, string? Phone, string? Designation, bool ReceiveSignOffEmails = true);
