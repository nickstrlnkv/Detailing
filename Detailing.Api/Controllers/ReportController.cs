using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs.Reports;

namespace Detailing.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReportController : ControllerBase
{
    private readonly IReportService _reportService;

    public ReportController(IReportService reportService)
    {
        _reportService = reportService;
    }

    #region Revenue Reports

    /// <summary>
    /// Получить отчет по выручке за период
    /// </summary>
    /// <param name="startDate">Начальная дата</param>
    /// <param name="endDate">Конечная дата</param>
    /// <returns>Отчет по выручке за период</returns>
    [HttpGet("revenue")]
    public async Task<ActionResult<RevenueReportDto>> GetRevenueReport(
        [FromQuery] DateTime startDate, 
        [FromQuery] DateTime endDate)
    {
        try
        {
            if (startDate > endDate)
            {
                return BadRequest("Начальная дата не может быть больше конечной даты");
            }

            var report = await _reportService.GetRevenueReportAsync(startDate, endDate);
            return Ok(report);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Ошибка при получении отчета по выручке: {ex.Message}");
        }
    }

    #endregion

    #region Service Reports

    /// <summary>
    /// Получить статистику услуг за период
    /// </summary>
    /// <param name="startDate">Начальная дата</param>
    /// <param name="endDate">Конечная дата</param>
    /// <returns>Статистика услуг за период</returns>
    [HttpGet("services")]
    public async Task<ActionResult<List<ServiceStatsDto>>> GetServiceStats(
        [FromQuery] DateTime startDate, 
        [FromQuery] DateTime endDate)
    {
        try
        {
            if (startDate > endDate)
            {
                return BadRequest("Начальная дата не может быть больше конечной даты");
            }

            var services = await _reportService.GetServiceStatsAsync(startDate, endDate);
            return Ok(services);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Ошибка при получении статистики услуг: {ex.Message}");
        }
    }

    #endregion

    #region Worker Reports

    /// <summary>
    /// Получить статистику работников за период
    /// </summary>
    /// <param name="startDate">Начальная дата</param>
    /// <param name="endDate">Конечная дата</param>
    /// <returns>Статистика работников за период</returns>
    [HttpGet("workers")]
    public async Task<ActionResult<List<WorkerStatsDto>>> GetWorkerStats(
        [FromQuery] DateTime startDate, 
        [FromQuery] DateTime endDate)
    {
        try
        {
            if (startDate > endDate)
            {
                return BadRequest("Начальная дата не может быть больше конечной даты");
            }

            var workers = await _reportService.GetWorkerStatsAsync(startDate, endDate);
            return Ok(workers);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Ошибка при получении статистики работников: {ex.Message}");
        }
    }

    #endregion

    #region Time Series Data

    /// <summary>
    /// Получить данные временного ряда для выручки и прибыли
    /// </summary>
    /// <param name="startDate">Начальная дата</param>
    /// <param name="endDate">Конечная дата</param>
    /// <returns>Данные временного ряда за период</returns>
    [HttpGet("timeseries")]
    public async Task<ActionResult<List<TimeSeriesDataPointDto>>> GetTimeSeriesData(
        [FromQuery] DateTime startDate, 
        [FromQuery] DateTime endDate)
    {
        try
        {
            if (startDate > endDate)
            {
                return BadRequest("Начальная дата не может быть больше конечной даты");
            }

            var data = await _reportService.GetTimeSeriesDataAsync(startDate, endDate);
            return Ok(data);
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"Ошибка при получении данных временного ряда: {ex.Message}");
        }
    }

    #endregion
}
