using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class DocumentRepository : TenantRepositoryBase, IDocumentRepository
{
    public DocumentRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<DocumentRecord>> GetAllAsync(int? taskId, int? subTaskId, CancellationToken ct = default) =>
        QuerySpAsync<DocumentRecord>("dbo.usp_FidaTM_Document_GetAll", new { TaskId = taskId }, ct);

    public Task<DocumentRecord?> GetByIdAsync(int documentId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<DocumentRecord>("dbo.usp_FidaTM_Document_GetById", new { DocumentId = documentId }, ct);

    public Task<int> CreateAsync(DocumentRecord d, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Document_Create", new { d.TaskId, d.StoredName, d.MimeType, d.SizeBytes, d.UploadedBy }, ct);

    public Task DeleteAsync(int documentId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Document_Delete", new { DocumentId = documentId }, ct);
}
