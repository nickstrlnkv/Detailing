using Detailing.Core.Data;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs.Order;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class OrderService : IOrderService
{
    private readonly DetailingDatabaseContext _context;

    public OrderService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<OrderDto>> GetAllAsync()
    {
        return await _context.Orders
            .Include(o => o.Client)
            .Select(o => new OrderDto
            {
                Id = o.Id,
                ClientId = o.ClientId,
                ClientName = o.Client.Name,
                Status = o.Status,
                TotalAmount = o.TotalAmount ?? 0,
                TotalCost = o.TotalCost ?? 0,
                Profit = o.Profit ?? 0,
                OrderDate = o.OrderDate ?? DateTime.MinValue,
            })
            .ToListAsync();
    }

    public async Task<OrderDto?> GetByIdAsync(int id)
    {
        var order = await _context.Orders
            .Include(o => o.Client)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null) return null;

        return new OrderDto
        {
            Id = order.Id,
            ClientId = order.ClientId,
            ClientName = order.Client.Name,
            Status = order.Status,
            TotalAmount = order.TotalAmount ?? 0,
            TotalCost = order.TotalCost ?? 0,
            Profit = order.Profit ?? 0,
            OrderDate = order.OrderDate ?? DateTime.MinValue,
        };
    }

    public async Task<OrderDto> CreateAsync(CreateOrderDto dto)
    {
        var order = new Order
        {
            ClientId = dto.ClientId,
            Status = OrderStatus.Created,
            OrderDate = DateTime.UtcNow,
        };

        _context.Orders.Add(order);
        await _context.SaveChangesAsync();

        return new OrderDto()
        {
            Id = order.Id,
            ClientId = order.ClientId,
            Status = order.Status,
            TotalAmount = order.TotalAmount ?? 0,
            TotalCost = order.TotalCost ?? 0,
            Profit = order.Profit ?? 0, // TODO: TEST (профит рассчитывается в базе)
            OrderDate = order.OrderDate ?? DateTime.MinValue,
        };
    }

    public async Task<bool> UpdateAsync(int id, UpdateOrderDto dto)
    {
        var order = await _context.Orders.FindAsync(id);
        if (order == null) return false;

        order.Status = dto.Status;
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var order = await _context.Orders.FindAsync(id);
        if (order == null) return false;

        _context.Orders.Remove(order);
        await _context.SaveChangesAsync();
        return true;
    }
}
