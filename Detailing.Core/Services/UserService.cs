using Detailing.Core.Data;
using Detailing.Core.DTOs.User;
using Detailing.Core.Entities;
using Detailing.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class UserService : IUserService
{
    private readonly DetailingDatabaseContext _context;

    public UserService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<UserDto>> GetAllAsync()
    {
        return await _context.Users
            .OrderBy(u => u.Username)
            .Select(u => new UserDto
            {
                Id = u.Id,
                Username = u.Username,
                Name = u.Name,
                Role = u.Role,
                CommissionPercent = u.CommissionPercent,
                Balance = u.Balance,
                CreatedAt = u.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<UserDto?> GetByIdAsync(int id)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return null;

        return new UserDto
        {
            Id = user.Id,
            Username = user.Username,
            Name = user.Name,
            Role = user.Role,
            CommissionPercent = user.CommissionPercent,
            Balance = user.Balance,
            CreatedAt = user.CreatedAt
        };
    }

    public async Task<UserDto> CreateAsync(CreateUserDto dto)
    {
        // Check if username already exists
        if (await _context.Users.AnyAsync(u => u.Username == dto.Username))
        {
            throw new InvalidOperationException("Пользователь с таким именем уже существует");
        }

        var user = new User
        {
            Username = dto.Username,
            Name = dto.Name,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = dto.Role,
            CommissionPercent = dto.CommissionPercent ?? 0,
            CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return new UserDto
        {
            Id = user.Id,
            Username = user.Username,
            Name = user.Name,
            Role = user.Role,
            CommissionPercent = user.CommissionPercent,
            Balance = user.Balance,
            CreatedAt = user.CreatedAt
        };
    }

    public async Task<UserDto?> UpdateAsync(int id, UpdateUserDto dto)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return null;

        // Check if new username already exists (if username is being changed)
        if (dto.Username != null && dto.Username != user.Username)
        {
            if (await _context.Users.AnyAsync(u => u.Username == dto.Username))
            {
                throw new InvalidOperationException("Пользователь с таким именем уже существует");
            }
            user.Username = dto.Username;
        }

        if (dto.Name != null)
        {
            user.Name = dto.Name;
        }

        if (dto.Password != null)
        {
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
        }

        if (dto.Role.HasValue)
        {
            user.Role = dto.Role.Value;
        }

        if (dto.CommissionPercent.HasValue)
        {
            user.CommissionPercent = dto.CommissionPercent.Value;
        }

        await _context.SaveChangesAsync();

        return new UserDto
        {
            Id = user.Id,
            Username = user.Username,
            Name = user.Name,
            Role = user.Role,
            CommissionPercent = user.CommissionPercent,
            Balance = user.Balance,
            CreatedAt = user.CreatedAt
        };
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return false;

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<UserProfileStatsDto?> GetProfileStatsAsync(int userId, DateTime? dateFrom = null, DateTime? dateTo = null)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return null;

        var ordersQuery = _context.Orderworkers
            .Include(ow => ow.Order)
                .ThenInclude(o => o.Client)
            .Include(ow => ow.Order)
                .ThenInclude(o => o.Vehicle)
            .Include(ow => ow.Order)
                .ThenInclude(o => o.Orderservices)
                    .ThenInclude(os => os.Service)
            .Where(ow => ow.UserId == userId);

        // Apply date filter
        if (dateFrom.HasValue)
        {
            ordersQuery = ordersQuery.Where(ow => ow.Order.OrderDate >= dateFrom.Value);
        }
        if (dateTo.HasValue)
        {
            // Включаем весь конечный день (до 23:59:59.9999999)
            var endDate = dateTo.Value.Date.AddDays(1).AddTicks(-1);
            ordersQuery = ordersQuery.Where(ow => ow.Order.OrderDate <= endDate);
        }

        var orderWorkers = await ordersQuery.ToListAsync();

        var groupedOrders = orderWorkers
            .GroupBy(ow => ow.OrderId)
            .Select(g =>
            {
                var firstOrder = g.First().Order;
                return new UserOrderDto
                {
                    OrderId = firstOrder.Id,
                    ClientName = firstOrder.Client.Name,
                    Status = firstOrder.Status.ToString(),
                    CarInfo = firstOrder.Vehicle != null
                        ? $"{firstOrder.Vehicle.CarManufacturer} {firstOrder.Vehicle.CarModel}"
                        : (firstOrder.Client.CarManufacturer != null && firstOrder.Client.CarModel != null
                            ? $"{firstOrder.Client.CarManufacturer} {firstOrder.Client.CarModel}"
                            : null),
                    VehicleRegistrationPlate = firstOrder.Vehicle?.VehicleRegistrationPlate
                        ?? firstOrder.Client.VehicleRegistrationPlate,
                    OrderDate = firstOrder.OrderDate ?? DateTime.MinValue,
                    EarnedAmount = g.Sum(x => x.EarnedAmount ?? 0),
                    Services = firstOrder.Orderservices.Select(os => os.Service.Name).ToList()
                };
            })
            .OrderByDescending(o => o.OrderDate)
            .ToList();

        return new UserProfileStatsDto
        {
            UserId = user.Id,
            Username = user.Username,
            Role = user.Role.ToString(),
            CommissionPercent = user.CommissionPercent,
            TotalOrders = groupedOrders.Count,
            TotalEarned = groupedOrders.Sum(o => o.EarnedAmount),
            Orders = groupedOrders
        };
    }
}
