using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IDocumentRepository
{
    Task<IReadOnlyList<DocumentRecord>> GetAllAsync(int? taskId, int? subTaskId, CancellationToken ct = default);
    Task<DocumentRecord?> GetByIdAsync(int documentId, CancellationToken ct = default);
    Task<int> CreateAsync(DocumentRecord doc, CancellationToken ct = default);
    Task DeleteAsync(int documentId, CancellationToken ct = default);
}
