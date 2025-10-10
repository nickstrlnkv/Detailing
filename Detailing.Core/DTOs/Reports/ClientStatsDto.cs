namespace Detailing.Core.DTOs.Reports;

public class ClientStatsDto
{
    public int TotalClients { get; set; }
    public int NewClientsThisMonth { get; set; }
    public int ActiveClients { get; set; }
    public decimal AverageOrdersPerClient { get; set; }
    public decimal AverageOrderValuePerClient { get; set; }
    public string? TopCarManufacturer { get; set; }
    public string? TopCarModel { get; set; }
    public string? MostCommonCarColor { get; set; }
}
