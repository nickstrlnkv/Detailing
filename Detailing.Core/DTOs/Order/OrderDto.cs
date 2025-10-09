using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Order;

public class OrderDto
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string ClientName { get; set; }
    public OrderStatus Status { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TotalCost { get; set; }
    public decimal Profit { get; set; }
    public DateTime OrderDate { get; set; }
}
