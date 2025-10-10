namespace Detailing.Core.DTOs.Reports;

public class InventoryUsageDto
{
    public DateOnly Month { get; set; }
    public int InventoryItemId { get; set; }
    public string InventoryItemName { get; set; } = null!;
    public decimal TotalUsed { get; set; }
    public decimal CostPrice { get; set; }
    public decimal TotalCost => TotalUsed * CostPrice;
}
