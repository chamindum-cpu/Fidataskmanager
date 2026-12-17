namespace FidaTaskManager.Domain.Exceptions;

public sealed class ForbiddenDomainException : DomainException
{
    public ForbiddenDomainException(string message = "You do not have permission to perform this action.")
        : base(message, 403, "FORBIDDEN") { }
}
