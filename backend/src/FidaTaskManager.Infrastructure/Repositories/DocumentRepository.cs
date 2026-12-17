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
        QueryAsync<DocumentRecord>("""
            SELECT id AS DocumentId, task_id AS TaskId, document_name AS OriginalName, document_name AS StoredName,
                   COALESCE(file_type, 'application/octet-stream') AS MimeType, COALESCE(file_size, 0) AS SizeBytes,
                   COALESCE(uploaded_by, 0) AS UploadedBy, COALESCE(upload_date, GETUTCDATE()) AS CreatedAt
            FROM dbo.documents
            WHERE (@TaskId IS NULL OR task_id = @TaskId)
            ORDER BY id DESC
            """, new { TaskId = taskId }, ct);

    public Task<DocumentRecord?> GetByIdAsync(int documentId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<DocumentRecord>("""
            SELECT id AS DocumentId, task_id AS TaskId, document_name AS OriginalName, document_name AS StoredName,
                   COALESCE(file_type, 'application/octet-stream') AS MimeType, COALESCE(file_size, 0) AS SizeBytes,
                   COALESCE(uploaded_by, 0) AS UploadedBy, COALESCE(upload_date, GETUTCDATE()) AS CreatedAt
            FROM dbo.documents WHERE id = @DocumentId
            """, new { DocumentId = documentId }, ct);

    public Task<int> CreateAsync(DocumentRecord doc, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.documents (task_id, document_name, file_type, file_size, uploaded_by, upload_date, created_at, updated_at)
            OUTPUT INSERTED.id
            VALUES (@TaskId, @StoredName, @MimeType, @SizeBytes, @UploadedBy, GETUTCDATE(), GETUTCDATE(), GETUTCDATE())
            """, doc, ct);

    public Task DeleteAsync(int documentId, CancellationToken ct = default) =>
        ExecuteAsync("DELETE FROM dbo.documents WHERE id = @DocumentId", new { DocumentId = documentId }, ct);
}
