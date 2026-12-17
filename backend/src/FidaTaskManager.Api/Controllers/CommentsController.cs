using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Exceptions;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/comments")]
public sealed class CommentsController : ApiControllerBase
{
    private readonly ICommentRepository _comments;
    private readonly IHtmlSanitizerService _sanitizer;

    public CommentsController(ICommentRepository comments, IHtmlSanitizerService sanitizer)
    {
        _comments = comments;
        _sanitizer = sanitizer;
    }

    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] int? taskId, [FromQuery] int? subTaskId, CancellationToken ct) =>
        Ok(await _comments.GetByTaskOrSubTaskAsync(taskId, subTaskId, ct));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCommentRequest request, CancellationToken ct)
    {
        var cleanHtml = _sanitizer.Sanitize(request.BodyHtml);
        if (string.IsNullOrWhiteSpace(cleanHtml))
            throw new ValidationDomainException("Comment body cannot be empty.");

        var id = await _comments.CreateAsync(new TaskComment
        {
            TaskId = request.TaskId, SubTaskId = request.SubTaskId, UserId = CurrentUserId,
            BodyHtml = cleanHtml, IsClientComment = request.IsClientComment, AttachmentsJson = request.AttachmentsJson
        }, ct);
        return Ok(new { commentId = id });
    }
}
