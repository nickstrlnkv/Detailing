using Detailing.Core.Data;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs.Client;
using Detailing.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class ClientService : IClientService
{
    private readonly DetailingDatabaseContext _context;

    public ClientService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<ClientDto>> GetAllAsync(string? search = null)
    {
        var query = _context.Clients.AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.ToLower();
            query = query.Where(c =>
                c.Name.ToLower().Contains(search) ||
                (c.PhoneNumber != null && c.PhoneNumber.Contains(search)) ||
                (c.VehicleRegistrationPlate != null && c.VehicleRegistrationPlate.ToLower().Contains(search))
            );
        }

        return await query
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new ClientDto
            {
                Id = c.Id,
                Name = c.Name,
                PhoneNumber = c.PhoneNumber,
                CarManufacturer = c.CarManufacturer,
                CarModel = c.CarModel,
                CarColor = c.CarColor,
                VehicleRegistrationPlate = c.VehicleRegistrationPlate,
                Source = c.Source,
                CreatedAt = c.CreatedAt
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
            VehicleRegistrationPlate = c.VehicleRegistrationPlate,
            Source = c.Source,
            CreatedAt = c.CreatedAt
        };
    }

    public async Task<ClientDto> CreateAsync(CreateClientDto dto)
    {
        var client = new Client
        {
            Name = dto.Name,
            PhoneNumber = dto.PhoneNumber,
            CarManufacturer = dto.CarManufacturer,
            CarModel = dto.CarModel,
            CarColor = dto.CarColor,
            VehicleRegistrationPlate = dto.VehicleRegistrationPlate,
            Source = dto.Source,
            CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)

        };

        _context.Clients.Add(client);
        await _context.SaveChangesAsync();

        return new ClientDto
        {
            Id = client.Id,
            Name = client.Name,
            PhoneNumber = client.PhoneNumber,
            CarManufacturer = client.CarManufacturer,
            CarModel = client.CarModel,
            CarColor = client.CarColor,
            VehicleRegistrationPlate = client.VehicleRegistrationPlate,
            Source = client.Source,
            CreatedAt = client.CreatedAt
        };
    }

    public async Task<ClientDto?> UpdateAsync(int id, UpdateClientDto dto)
    {
        var client = await _context.Clients.FindAsync(id);
        if (client == null) return null;

        client.Name = dto.Name;
        client.PhoneNumber = dto.PhoneNumber;
        client.CarManufacturer = dto.CarManufacturer;
        client.CarModel = dto.CarModel;
        client.CarColor = dto.CarColor;
        client.VehicleRegistrationPlate = dto.VehicleRegistrationPlate;
        client.Source = dto.Source;

        await _context.SaveChangesAsync();

        return new ClientDto
        {
            Id = client.Id,
            Name = client.Name,
            PhoneNumber = client.PhoneNumber,
            CarManufacturer = client.CarManufacturer,
            CarModel = client.CarModel,
            CarColor = client.CarColor,
            VehicleRegistrationPlate = client.VehicleRegistrationPlate,
            Source = client.Source,
            CreatedAt = client.CreatedAt
        };
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var client = await _context.Clients.FindAsync(id);
        if (client == null) return false;

        _context.Clients.Remove(client);
        await _context.SaveChangesAsync();
        return true;
    }
}
