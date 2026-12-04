namespace Detailing.Core.DTOs.Order;

public class UpdateOrderDetailsDto
{
    public List<OrderServiceDto> Services { get; set; } = new();
    public decimal? OverheadAmount { get; set; }
    public string? PaymentType { get; set; }
}

public class CompleteOrderDto
{
    public string PaymentType { get; set; } = null!;
    public List<OrderInventoryUsageDto> InventoryUsages { get; set; } = new();
    public decimal? ManualConsumablesCost { get; set; }
}
