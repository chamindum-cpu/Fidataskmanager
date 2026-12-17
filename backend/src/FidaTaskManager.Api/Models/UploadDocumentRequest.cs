using Microsoft.AspNetCore.Http;

namespace FidaTaskManager.Api.Models;

public sealed class UploadDocumentRequest
{
    public IFormFile File { get; set; } = default!;
    public int? TaskId { get; set; }
    public int? SubTaskId { get; set; }
}
