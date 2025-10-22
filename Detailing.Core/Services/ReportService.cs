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
        // Включаем весь конечный день (до 23:59:59)
        var endDateInclusive = endDate.Date.AddDays(1).AddTicks(-1);
        
        var stats = await _context.Orders
            .Where(o => o.OrderDate >= startDate && o.OrderDate <= endDateInclusive)
            .GroupBy(o => 1)
            .Select(g => new
            {
                TotalRevenue = g.Sum(o => o.TotalAmount ?? 0),
                TotalProfit = g.Sum(o => o.Profit ?? 0),
                TotalOrders = g.Count()
            })
            .FirstOrDefaultAsync();

        return new RevenueReportDto
        {
            TotalRevenue = stats?.TotalRevenue ?? 0,
            TotalProfit = stats?.TotalProfit ?? 0,
            TotalOrders = stats?.TotalOrders ?? 0,
            StartDate = startDate,
            EndDate = endDate
        };
    }

    public async Task<List<ServiceStatsDto>> GetServiceStatsAsync(DateTime startDate, DateTime endDate)
    {
        // Включаем весь конечный день (до 23:59:59)
        var endDateInclusive = endDate.Date.AddDays(1).AddTicks(-1);
        
        var serviceStats = await _context.Orderservices
            .Include(os => os.Service)
            .Include(os => os.Order)
            .Where(os => os.Order.OrderDate >= startDate && os.Order.OrderDate <= endDateInclusive)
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

    public async Task<List<WorkerStatsDto>> GetWorkerStatsAsync(DateTime startDate, DateTime endDate)
    {
        // Включаем весь конечный день (до 23:59:59)
        var endDateInclusive = endDate.Date.AddDays(1).AddTicks(-1);
        
        var workerStats = await _context.Set<Entities.OrderWorker>()
            .Include(ow => ow.User)
            .Include(ow => ow.Order)
            .Where(ow => ow.Order.OrderDate >= startDate && ow.Order.OrderDate <= endDateInclusive)
            .GroupBy(ow => new { ow.UserId, ow.User.Username, ow.User.Name, ow.User.Role })
            .Select(g => new WorkerStatsDto
            {
                UserId = g.Key.UserId,
                Username = g.Key.Username,
                Name = g.Key.Name,
                Role = g.Key.Role.ToString(),
                OrdersCompleted = g.Count(),
                TotalEarned = g.Sum(ow => ow.EarnedAmount ?? 0)
            })
            .OrderByDescending(w => w.TotalEarned)
            .ToListAsync();

        return workerStats ?? new List<WorkerStatsDto>();
    }

    public async Task<List<TimeSeriesDataPointDto>> GetTimeSeriesDataAsync(DateTime startDate, DateTime endDate)
    {
        // Включаем весь конечный день (до 23:59:59)
        var endDateInclusive = endDate.Date.AddDays(1).AddTicks(-1);
        
        var orders = await _context.Orders
            .Where(o => o.OrderDate >= startDate && o.OrderDate <= endDateInclusive && o.OrderDate != null)
            .OrderBy(o => o.OrderDate)
            .ToListAsync();

        var groupedByDate = orders
            .Where(o => o.OrderDate.HasValue)
            .GroupBy(o => o.OrderDate!.Value.Date)
            .Select(g => new TimeSeriesDataPointDto
            {
                Date = g.Key,
                Revenue = g.Sum(o => o.TotalAmount ?? 0),
                Profit = g.Sum(o => o.Profit ?? 0)
            })
            .OrderBy(d => d.Date)
            .ToList();

        return groupedByDate;
    }
}
