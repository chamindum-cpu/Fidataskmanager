using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class TemplateRepository : TenantRepositoryBase, ITemplateRepository
{
    public TemplateRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<ProjectTemplate>> GetAllAsync(CancellationToken ct = default) =>
        QueryAsync<ProjectTemplate>("""
            SELECT TemplateId, TemplateName, COALESCE(Section, 'General') AS Section, COALESCE(TimeRange, '') AS TimeRange,
                   Description, COALESCE(TemplateData, '[]') AS StructureJson, COALESCE(CreatedBy, 0) AS CreatedBy,
                   COALESCE(CreatedAt, GETUTCDATE()) AS CreatedAt
            FROM dbo.ProjectTemplates ORDER BY Section, TemplateName
            """, null, ct);

    public Task<ProjectTemplate?> GetByIdAsync(int templateId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<ProjectTemplate>("""
            SELECT TemplateId, TemplateName, COALESCE(Section, 'General') AS Section, COALESCE(TimeRange, '') AS TimeRange,
                   Description, COALESCE(TemplateData, '[]') AS StructureJson, COALESCE(CreatedBy, 0) AS CreatedBy,
                   COALESCE(CreatedAt, GETUTCDATE()) AS CreatedAt
            FROM dbo.ProjectTemplates WHERE TemplateId = @TemplateId
            """, new { TemplateId = templateId }, ct);

    public Task<int> CreateAsync(ProjectTemplate template, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.ProjectTemplates (TemplateName, Section, TimeRange, Description, TemplateData, CreatedBy, CreatedAt)
            OUTPUT INSERTED.TemplateId
            VALUES (@TemplateName, @Section, @TimeRange, @Description, @StructureJson, @CreatedBy, GETUTCDATE())
            """, template, ct);

    public Task UpdateAsync(ProjectTemplate template, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.ProjectTemplates
            SET TemplateName = @TemplateName, Section = @Section, TimeRange = @TimeRange, Description = @Description, TemplateData = @StructureJson
            WHERE TemplateId = @TemplateId
            """, template, ct);

    public Task DeleteAsync(int templateId, CancellationToken ct = default) =>
        ExecuteAsync("DELETE FROM dbo.ProjectTemplates WHERE TemplateId = @TemplateId", new { TemplateId = templateId }, ct);
}
