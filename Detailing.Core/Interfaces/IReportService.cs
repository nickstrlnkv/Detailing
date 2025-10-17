using Detailing.Core.DTOs.Reports;
namespace Detailing.Core.Interfaces;

public interface IReportService
{
    Task<RevenueReportDto> GetRevenueReportAsync(DateTime startDate, DateTime endDate);
    Task<List<ServiceStatsDto>> GetServiceStatsAsync(DateTime startDate, DateTime endDate);
    Task<List<WorkerStatsDto>> GetWorkerStatsAsync(DateTime startDate, DateTime endDate);
    Task<List<TimeSeriesDataPointDto>> GetTimeSeriesDataAsync(DateTime startDate, DateTime endDate);
}
