using FidaTaskManager.Domain.Entities;

namespace FidaTaskManager.Domain.Interfaces;

public interface IClientRepository
{
    Task<IReadOnlyList<Client>> GetAllAsync(CancellationToken ct = default);
    Task<Client?> GetByIdAsync(int clientId, CancellationToken ct = default);
    Task<int> CreateAsync(Client client, CancellationToken ct = default);
    Task UpdateAsync(Client client, CancellationToken ct = default);
    Task<IReadOnlyList<ClientContact>> GetContactsAsync(int clientId, CancellationToken ct = default);
    Task<int> AddContactAsync(ClientContact contact, CancellationToken ct = default);
    Task DeleteContactAsync(int contactId, CancellationToken ct = default);
}
