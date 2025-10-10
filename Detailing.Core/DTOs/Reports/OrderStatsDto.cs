using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Reports;

public class OrderStatsDto
{
    public int TotalOrders { get; set; }
    public int CreatedOrders { get; set; }
    public int InGarageOrders { get; set; }
    public int InProgressOrders { get; set; }
    public int DoneOrders { get; set; }
    public int TakenOrders { get; set; }
    public decimal AverageOrderValue { get; set; }
    public DateOnly? FirstOrderDate { get; set; }
    public DateOnly? LastOrderDate { get; set; }
}

public class OrderStatusCountDto
{
    public OrderStatus Status { get; set; }
    public int Count { get; set; }
    public decimal TotalValue { get; set; }
}
