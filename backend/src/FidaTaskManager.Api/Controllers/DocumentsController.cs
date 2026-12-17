using FidaTaskManager.Api.Models;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/documents")]
public sealed class DocumentsController : ApiControllerBase
{
    private readonly IDocumentRepository _docs;
    private readonly ITenantContext _tenant;
    private readonly UploadOptions _uploadOptions;

    public DocumentsController(IDocumentRepository docs, ITenantContext tenant, IOptions<UploadOptions> uploadOptions)
    {
        _docs = docs;
        _tenant = tenant;
        _uploadOptions = uploadOptions.Value;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? taskId, [FromQuery] int? subTaskId, CancellationToken ct) =>
        Ok(await _docs.GetAllAsync(taskId, subTaskId, ct));

    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(10_485_760)]
    public async Task<IActionResult> Upload([FromForm] UploadDocumentRequest request, CancellationToken ct)
    {
        var file = request.File;
        var taskId = request.TaskId;
        var subTaskId = request.SubTaskId;
        if (file is null || file.Length == 0) throw new ValidationDomainException("File is required.");
        if (file.Length > _uploadOptions.MaxFileSizeBytes) throw new ValidationDomainException("File exceeds maximum allowed size of 10 MB.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!_uploadOptions.AllowedExtensions.Contains(ext)) throw new ValidationDomainException($"File extension '{ext}' is not permitted.");

        var tenantDir = Path.GetFullPath(Path.Combine(_uploadOptions.RootPath, _tenant.ClientCode));
        Directory.CreateDirectory(tenantDir);

        var storedName = $"{Guid.NewGuid():N}{ext}";
        await using (var stream = System.IO.File.Create(Path.Combine(tenantDir, storedName)))
            await file.CopyToAsync(stream, ct);

        var id = await _docs.CreateAsync(new DocumentRecord
        {
            TaskId = taskId, SubTaskId = subTaskId, OriginalName = Path.GetFileName(file.FileName),
            StoredName = storedName, MimeType = file.ContentType, SizeBytes = file.Length, UploadedBy = CurrentUserId
        }, ct);

        return Ok(new { documentId = id, originalName = Path.GetFileName(file.FileName) });
    }

    [HttpGet("{id:int}/download")]
    public async Task<IActionResult> Download(int id, CancellationToken ct)
    {
        var doc = await _docs.GetByIdAsync(id, ct) ?? throw new NotFoundException("Document", id);
        var tenantDir = Path.GetFullPath(Path.Combine(_uploadOptions.RootPath, _tenant.ClientCode));
        var fullPath = Path.GetFullPath(Path.Combine(tenantDir, doc.StoredName));

        if (!fullPath.StartsWith(tenantDir, StringComparison.OrdinalIgnoreCase) || !System.IO.File.Exists(fullPath))
            throw new NotFoundException("Document file", id);

        return PhysicalFile(fullPath, doc.MimeType, doc.OriginalName);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _docs.DeleteAsync(id, ct);
        return NoContent();
    }
}
