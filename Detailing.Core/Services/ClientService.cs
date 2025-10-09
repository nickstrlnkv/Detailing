using Detailing.Core.Data;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs.Client;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class ClientService : IClientService
{
    private readonly DetailingDatabaseContext _context;

    public ClientService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<ClientDto>> GetAllAsync()
    {
        return await _context.Clients
            .Select(c => new ClientDto
            {
                Id = c.Id,
                Name = c.Name,
                PhoneNumber = c.PhoneNumber,
                CarManufacturer = c.CarManufacturer,
                CarModel = c.CarModel,
                CarColor = c.CarColor,
                VehicleRegistrationPlate = c.VehicleRegistrationPlate
            })
            .ToListAsync();
    }

    public async Task<ClientDto?> GetByIdAsync(int id)
    {
        var c = await _context.Clients.FindAsync(id);
        if (c == null) return null;

        return new ClientDto
        {
            Id = c.Id,
            Name = c.Name,
            PhoneNumber = c.PhoneNumber,
            CarManufacturer = c.CarManufacturer,
            CarModel = c.CarModel,
            CarColor = c.CarColor,
            VehicleRegistrationPlate = c.VehicleRegistrationPlate
        };
    }
}
