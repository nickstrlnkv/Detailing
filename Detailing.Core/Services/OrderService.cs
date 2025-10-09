using Detailing.Core.Data;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs.Order;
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
}
