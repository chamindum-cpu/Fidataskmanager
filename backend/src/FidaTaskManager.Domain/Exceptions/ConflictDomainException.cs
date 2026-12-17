namespace FidaTaskManager.Domain.Exceptions;

public sealed class ConflictDomainException : DomainException
{
    public ConflictDomainException(string message)
        : base(message, 409, "CONFLICT") { }
}
