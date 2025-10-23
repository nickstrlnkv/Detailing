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
            .Include(c => c.Vehicles)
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
                CreatedAt = c.CreatedAt,
                Vehicles = c.Vehicles.Select(v => new ClientVehicleDto
                {
                    Id = v.Id,
                    ClientId = v.ClientId,
                    CarManufacturer = v.CarManufacturer,
                    CarModel = v.CarModel,
                    CarColor = v.CarColor,
                    VehicleRegistrationPlate = v.VehicleRegistrationPlate,
                    IsPrimary = v.IsPrimary,
                    CreatedAt = v.CreatedAt
                }).ToList()
            })
            .ToListAsync();
    }

    public async Task<ClientDto?> GetByIdAsync(int id)
    {
        var c = await _context.Clients
            .Include(c => c.Vehicles)
            .FirstOrDefaultAsync(c => c.Id == id);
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
            CreatedAt = c.CreatedAt,
            Vehicles = c.Vehicles.Select(v => new ClientVehicleDto
            {
                Id = v.Id,
                ClientId = v.ClientId,
                CarManufacturer = v.CarManufacturer,
                CarModel = v.CarModel,
                CarColor = v.CarColor,
                VehicleRegistrationPlate = v.VehicleRegistrationPlate,
                IsPrimary = v.IsPrimary,
                CreatedAt = v.CreatedAt
            }).ToList()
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

        // Create primary vehicle from client data if provided
        if (!string.IsNullOrEmpty(dto.CarManufacturer) || !string.IsNullOrEmpty(dto.CarModel))
        {
            var primaryVehicle = new ClientVehicle
            {
                ClientId = client.Id,
                CarManufacturer = dto.CarManufacturer,
                CarModel = dto.CarModel,
                CarColor = dto.CarColor,
                VehicleRegistrationPlate = dto.VehicleRegistrationPlate,
                IsPrimary = true,
                CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
            };
            _context.ClientVehicles.Add(primaryVehicle);
        }

        // Add additional vehicles if provided
        if (dto.AdditionalVehicles != null && dto.AdditionalVehicles.Any())
        {
            foreach (var vehicleDto in dto.AdditionalVehicles)
            {
                var vehicle = new ClientVehicle
                {
                    ClientId = client.Id,
                    CarManufacturer = vehicleDto.CarManufacturer,
                    CarModel = vehicleDto.CarModel,
                    CarColor = vehicleDto.CarColor,
                    VehicleRegistrationPlate = vehicleDto.VehicleRegistrationPlate,
                    IsPrimary = vehicleDto.IsPrimary,
                    CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                };
                _context.ClientVehicles.Add(vehicle);
            }
        }

        await _context.SaveChangesAsync();

        // Reload with vehicles
        var createdClient = await _context.Clients
            .Include(c => c.Vehicles)
            .FirstOrDefaultAsync(c => c.Id == client.Id);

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
            CreatedAt = client.CreatedAt,
            Vehicles = createdClient?.Vehicles.Select(v => new ClientVehicleDto
            {
                Id = v.Id,
                ClientId = v.ClientId,
                CarManufacturer = v.CarManufacturer,
                CarModel = v.CarModel,
                CarColor = v.CarColor,
                VehicleRegistrationPlate = v.VehicleRegistrationPlate,
                IsPrimary = v.IsPrimary,
                CreatedAt = v.CreatedAt
            }).ToList()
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

        // Reload with vehicles
        var updatedClient = await _context.Clients
            .Include(c => c.Vehicles)
            .FirstOrDefaultAsync(c => c.Id == id);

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
            CreatedAt = client.CreatedAt,
            Vehicles = updatedClient?.Vehicles.Select(v => new ClientVehicleDto
            {
                Id = v.Id,
                ClientId = v.ClientId,
                CarManufacturer = v.CarManufacturer,
                CarModel = v.CarModel,
                CarColor = v.CarColor,
                VehicleRegistrationPlate = v.VehicleRegistrationPlate,
                IsPrimary = v.IsPrimary,
                CreatedAt = v.CreatedAt
            }).ToList()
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

    public async Task<ClientVehicleDto> AddVehicleAsync(int clientId, CreateClientVehicleDto dto)
    {
        var vehicle = new ClientVehicle
        {
            ClientId = clientId,
            CarManufacturer = dto.CarManufacturer,
            CarModel = dto.CarModel,
            CarColor = dto.CarColor,
            VehicleRegistrationPlate = dto.VehicleRegistrationPlate,
            IsPrimary = dto.IsPrimary,
            CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
        };

        _context.ClientVehicles.Add(vehicle);
        await _context.SaveChangesAsync();

        return new ClientVehicleDto
        {
            Id = vehicle.Id,
            ClientId = vehicle.ClientId,
            CarManufacturer = vehicle.CarManufacturer,
            CarModel = vehicle.CarModel,
            CarColor = vehicle.CarColor,
            VehicleRegistrationPlate = vehicle.VehicleRegistrationPlate,
            IsPrimary = vehicle.IsPrimary,
            CreatedAt = vehicle.CreatedAt
        };
    }

    public async Task<ClientVehicleDto?> UpdateVehicleAsync(int vehicleId, CreateClientVehicleDto dto)
    {
        var vehicle = await _context.ClientVehicles.FindAsync(vehicleId);
        if (vehicle == null) return null;

        vehicle.CarManufacturer = dto.CarManufacturer;
        vehicle.CarModel = dto.CarModel;
        vehicle.CarColor = dto.CarColor;
        vehicle.VehicleRegistrationPlate = dto.VehicleRegistrationPlate;
        vehicle.IsPrimary = dto.IsPrimary;

        await _context.SaveChangesAsync();

        return new ClientVehicleDto
        {
            Id = vehicle.Id,
            ClientId = vehicle.ClientId,
            CarManufacturer = vehicle.CarManufacturer,
            CarModel = vehicle.CarModel,
            CarColor = vehicle.CarColor,
            VehicleRegistrationPlate = vehicle.VehicleRegistrationPlate,
            IsPrimary = vehicle.IsPrimary,
            CreatedAt = vehicle.CreatedAt
        };
    }

    public async Task<bool> DeleteVehicleAsync(int vehicleId)
    {
        var vehicle = await _context.ClientVehicles.FindAsync(vehicleId);
        if (vehicle == null) return false;

        _context.ClientVehicles.Remove(vehicle);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<ClientVehicleDto>> GetClientVehiclesAsync(int clientId)
    {
        return await _context.ClientVehicles
            .Where(v => v.ClientId == clientId)
            .OrderByDescending(v => v.IsPrimary)
            .ThenByDescending(v => v.CreatedAt)
            .Select(v => new ClientVehicleDto
            {
                Id = v.Id,
                ClientId = v.ClientId,
                CarManufacturer = v.CarManufacturer,
                CarModel = v.CarModel,
                CarColor = v.CarColor,
                VehicleRegistrationPlate = v.VehicleRegistrationPlate,
                IsPrimary = v.IsPrimary,
                CreatedAt = v.CreatedAt
            })
            .ToListAsync();
    }
}
