namespace Detailing.Core.DTOs.Reports;

public class WorkerStatsDto
{
    public int UserId { get; set; }
    public string Username { get; set; } = null!;
    public string? Name { get; set; }
    public string Role { get; set; } = null!;
    public long OrdersCompleted { get; set; }
    public decimal TotalEarned { get; set; }
    public decimal AverageEarningPerOrder => OrdersCompleted > 0 ? TotalEarned / OrdersCompleted : 0;
}
