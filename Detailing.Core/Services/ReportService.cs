using Detailing.Core.Data;
using Detailing.Core.DTOs.Reports;
using Detailing.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class ReportService : IReportService
{
    private readonly DetailingDatabaseContext _context;

    public ReportService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<RevenueReportDto> GetRevenueReportAsync(DateTime startDate, DateTime endDate)
    {
        var stats = await _context.Orders
            .Where(o => o.OrderDate >= startDate && o.OrderDate <= endDate)
            .GroupBy(o => 1)
            .Select(g => new
            {
                TotalRevenue = g.Sum(o => o.TotalAmount ?? 0),
                TotalOrders = g.Count()
            })
            .FirstOrDefaultAsync();

        return new RevenueReportDto
        {
            TotalRevenue = stats?.TotalRevenue ?? 0,
            TotalOrders = stats?.TotalOrders ?? 0,
            StartDate = startDate,
            EndDate = endDate
        };
    }

    public async Task<List<ServiceStatsDto>> GetServiceStatsAsync(DateTime startDate, DateTime endDate)
    {
        var serviceStats = await _context.Orderservices
            .Include(os => os.Service)
            .Include(os => os.Order)
            .Where(os => os.Order.OrderDate >= startDate && os.Order.OrderDate <= endDate)
            .GroupBy(os => new { os.Service.Name })
            .Select(g => new ServiceStatsDto
            {
                ServiceName = g.Key.Name,
                OrdersCount = g.Count(),
                TotalRevenue = g.Sum(os => os.CustomPrice)
            })
            .OrderByDescending(s => s.TotalRevenue)
            .ToListAsync();

        return serviceStats;
    }
}
