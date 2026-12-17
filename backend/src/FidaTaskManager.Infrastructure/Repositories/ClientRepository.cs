using FidaTaskManager.Domain.Entities;
using FidaTaskManager.Domain.Interfaces;
using FidaTaskManager.Infrastructure.Configuration;
using FidaTaskManager.Infrastructure.Data;
using Microsoft.Extensions.Options;

namespace FidaTaskManager.Infrastructure.Repositories;

public sealed class ClientRepository : TenantRepositoryBase, IClientRepository
{
    public ClientRepository(ITenantConnectionFactory factory, IOptions<DatabaseOptions> options) : base(factory, options) { }

    public Task<IReadOnlyList<Client>> GetAllAsync(CancellationToken ct = default) =>
        QueryAsync<Client>("""
            SELECT ClientID AS ClientId, ClientName, ClientType AS ClientCode, Address,
                   COALESCE(IsActive, CAST(1 AS BIT)) AS IsActive, COALESCE(CreatedDate, GETUTCDATE()) AS CreatedAt
            FROM dbo.Clients WHERE COALESCE(IsActive, 1) = 1 ORDER BY ClientName
            """, null, ct);

    public Task<Client?> GetByIdAsync(int clientId, CancellationToken ct = default) =>
        QuerySingleOrDefaultAsync<Client>(
            "SELECT ClientID AS ClientId, ClientName, ClientType AS ClientCode, Address, COALESCE(IsActive, CAST(1 AS BIT)) AS IsActive FROM dbo.Clients WHERE ClientID = @ClientId",
            new { ClientId = clientId }, ct);

    public Task<int> CreateAsync(Client client, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.Clients (ClientName, ClientType, Address, IsActive, CreatedDate, UpdatedDate)
            OUTPUT INSERTED.ClientID
            VALUES (@ClientName, @ClientCode, @Address, 1, GETUTCDATE(), GETUTCDATE())
            """, client, ct);

    public Task UpdateAsync(Client client, CancellationToken ct = default) =>
        ExecuteAsync("""
            UPDATE dbo.Clients SET ClientName = @ClientName, ClientType = @ClientCode, Address = @Address, IsActive = @IsActive, UpdatedDate = GETUTCDATE()
            WHERE ClientID = @ClientId
            """, client, ct);

    public Task<IReadOnlyList<ClientContact>> GetContactsAsync(int clientId, CancellationToken ct = default) =>
        QueryAsync<ClientContact>("""
            SELECT ContactId, ClientId, ContactPersonName AS FullName, Email,
                   CAST(1 AS BIT) AS ReceiveSignOffEmails, CAST(1 AS BIT) AS IsActive
            FROM dbo.ClientContacts WHERE ClientId = @ClientId ORDER BY ContactPersonName
            """, new { ClientId = clientId }, ct);

    public Task<int> AddContactAsync(ClientContact contact, CancellationToken ct = default) =>
        ExecuteScalarAsync<int>("""
            INSERT INTO dbo.ClientContacts (ClientId, ContactPersonName, Email)
            OUTPUT INSERTED.ContactId VALUES (@ClientId, @FullName, @Email)
            """, contact, ct);

    public Task DeleteContactAsync(int contactId, CancellationToken ct = default) =>
        ExecuteAsync("DELETE FROM dbo.ClientContacts WHERE ContactId = @ContactId", new { ContactId = contactId }, ct);
}
