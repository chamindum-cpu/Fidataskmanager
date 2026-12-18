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
        QuerySpAsync<ProjectTemplate>("dbo.usp_FidaTM_Template_GetAll", null, ct);

    public Task<ProjectTemplate?> GetByIdAsync(int templateId, CancellationToken ct = default) =>
        QuerySingleOrDefaultSpAsync<ProjectTemplate>("dbo.usp_FidaTM_Template_GetById", new { TemplateId = templateId }, ct);

    public Task<int> CreateAsync(ProjectTemplate t, CancellationToken ct = default) =>
        ExecuteScalarSpAsync<int>("dbo.usp_FidaTM_Template_Create", new { t.TemplateName, t.Section, t.TimeRange, t.Description, t.StructureJson, t.CreatedBy }, ct);

    public Task UpdateAsync(ProjectTemplate t, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Template_Update", new { t.TemplateId, t.TemplateName, t.Section, t.TimeRange, t.Description, t.StructureJson }, ct);

    public Task DeleteAsync(int templateId, CancellationToken ct = default) =>
        ExecuteSpAsync("dbo.usp_FidaTM_Template_Delete", new { TemplateId = templateId }, ct);
}
