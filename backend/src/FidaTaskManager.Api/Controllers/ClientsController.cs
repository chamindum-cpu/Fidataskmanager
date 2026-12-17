using FidaTaskManager.Application.DTOs;
using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FidaTaskManager.Api.Controllers;

[Authorize]
[Route("api/v1/clients")]
public sealed class ClientsController : ApiControllerBase
{
    private readonly IClientRepository _clients;
    public ClientsController(IClientRepository clients) => _clients = clients;

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) => Ok(await _clients.GetAllAsync(ct));

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> Create([FromBody] CreateClientRequest request, CancellationToken ct)
    {
        var id = await _clients.CreateAsync(new Client
        {
            ClientName = request.ClientName.Trim(), ClientCode = request.ClientCode?.Trim(),
            Email = request.Email, Phone = request.Phone, Address = request.Address, IsActive = true
        }, ct);
        return Ok(new { clientId = id });
    }

    [HttpGet("{clientId:int}/contacts")]
    public async Task<IActionResult> GetContacts(int clientId, CancellationToken ct) => Ok(await _clients.GetContactsAsync(clientId, ct));

    [HttpPost("{clientId:int}/contacts")]
    [Authorize(Roles = "SuperAdmin,Admin,ProjectMaster")]
    public async Task<IActionResult> AddContact(int clientId, [FromBody] CreateClientContactRequest request, CancellationToken ct)
    {
        var id = await _clients.AddContactAsync(new ClientContact
        {
            ClientId = clientId, FullName = request.FullName.Trim(), Email = request.Email.Trim(),
            Phone = request.Phone, Designation = request.Designation, ReceiveSignOffEmails = request.ReceiveSignOffEmails
        }, ct);
        return Ok(new { contactId = id });
    }

    [HttpDelete("contacts/{contactId:int}")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public async Task<IActionResult> DeleteContact(int contactId, CancellationToken ct)
    {
        await _clients.DeleteContactAsync(contactId, ct);
        return NoContent();
    }
}
