namespace FidaTaskManager.Domain.Exceptions;

public sealed class UnauthorizedDomainException : DomainException
{
    public UnauthorizedDomainException(string message = "Invalid credentials or session expired.")
        : base(message, 401, "UNAUTHORIZED") { }
}
