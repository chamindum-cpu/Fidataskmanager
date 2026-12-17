namespace FidaTaskManager.Domain.Exceptions;

public sealed class ValidationDomainException : DomainException
{
    public IReadOnlyDictionary<string, string[]> Errors { get; }

    public ValidationDomainException(string message, IReadOnlyDictionary<string, string[]>? errors = null)
        : base(message, 400, "VALIDATION_ERROR")
    {
        Errors = errors ?? new Dictionary<string, string[]>();
    }
}
