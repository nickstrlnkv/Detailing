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
    Task<ClientVehicleDto> AddVehicleAsync(int clientId, CreateClientVehicleDto dto);
    Task<ClientVehicleDto?> UpdateVehicleAsync(int vehicleId, CreateClientVehicleDto dto);
    Task<bool> DeleteVehicleAsync(int vehicleId);
    Task<IEnumerable<ClientVehicleDto>> GetClientVehiclesAsync(int clientId);
}
