using Detailing.Core.Entities;
using Detailing.Core.DTOs.Client;


namespace Detailing.Core.Interfaces;

public interface IClientService
{
    Task<IEnumerable<ClientDto>> GetAllAsync(string? search = null);
    Task<ClientDto?> GetByIdAsync(int id);
    Task<ClientDto> CreateAsync(CreateClientDto dto);
    Task<ClientDto?> UpdateAsync(int id, UpdateClientDto dto);
    Task<bool> DeleteAsync(int id);
}
