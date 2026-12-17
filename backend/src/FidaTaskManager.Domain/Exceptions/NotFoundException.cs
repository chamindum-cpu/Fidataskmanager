namespace FidaTaskManager.Domain.Exceptions;

public sealed class NotFoundException : DomainException
{
    public NotFoundException(string entityName, object key)
        : base($"{entityName} ({key}) was not found.", 404, "NOT_FOUND") { }
}
