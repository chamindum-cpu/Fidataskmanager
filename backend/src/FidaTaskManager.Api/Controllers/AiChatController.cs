using FidaTaskManager.Application.DTOs.AiChat;
using FidaTaskManager.Application.Services;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/ai-chat")]
public sealed class AiChatController : ApiControllerBase
{
    private readonly IAiChatService _aiChat;
    private readonly ITenantContext _tenant;

    public AiChatController(IAiChatService aiChat, ITenantContext tenant)
    {
        _aiChat = aiChat;
        _tenant = tenant;
    }

    [HttpGet("sessions")]
    public async Task<IActionResult> GetSessions([FromQuery] int? customerId, CancellationToken ct) =>
        Ok(await _aiChat.GetSessionsAsync(_tenant.ClientCode, CurrentUserId, customerId, ct));

    [HttpGet("sessions/{sessionId:int}/messages")]
    public async Task<IActionResult> GetMessages(int sessionId, CancellationToken ct) =>
        Ok(await _aiChat.GetMessagesAsync(sessionId, _tenant.ClientCode, CurrentUserId, ct));

    [HttpPost("send")]
    public async Task<IActionResult> Send([FromBody] SendAiMessageRequest request, CancellationToken ct) =>
        Ok(await _aiChat.SendMessageAsync(request, _tenant.ClientCode, CurrentUserId, CurrentUserRole, ct));

    [HttpDelete("sessions/{sessionId:int}")]
    public async Task<IActionResult> DeleteSession(int sessionId, CancellationToken ct)
    {
        await _aiChat.DeleteSessionAsync(sessionId, _tenant.ClientCode, CurrentUserId, ct);
        return NoContent();
    }
}
