namespace Detailing.Core.DTOs.Order;

public class AddInventoryToOrderDto
{
    public List<OrderInventoryUsageDto> InventoryUsages { get; set; } = new();
    public string PaymentType { get; set; } = null!;
    public bool? ChangeStatusToDone { get; set; } = true; // По умолчанию true для обратной совместимости
    public decimal? ManualConsumablesCost { get; set; }
}

public class OrderInventoryUsageDto
{
    public int InventoryItemId { get; set; }
    public decimal Quantity { get; set; }
}
