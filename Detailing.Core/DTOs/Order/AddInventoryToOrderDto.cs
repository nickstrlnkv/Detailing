namespace Detailing.Core.DTOs.Order;

public class AddInventoryToOrderDto
{
    public List<OrderInventoryUsageDto> InventoryUsages { get; set; } = new();
}

public class OrderInventoryUsageDto
{
    public int InventoryItemId { get; set; }
    public decimal Quantity { get; set; }
}
