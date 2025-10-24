namespace Detailing.Core.DTOs.Order;

public class OrderInventoryUsageDetailDto
{
    public int Id { get; set; }
    public int InventoryItemId { get; set; }
    public string InventoryItemName { get; set; } = null!;
    public decimal QuantityUsed { get; set; }
    public string Unit { get; set; } = null!;
    public decimal CostPrice { get; set; }
}
