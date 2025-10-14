namespace Detailing.Core.DTOs.Reports;

public class RevenueReportDto
{
    public decimal TotalRevenue { get; set; }
    public decimal TotalProfit { get; set; }
    public int TotalOrders { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
}

