using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Inventory;

public class InventoryItemDto
{
    public int Id { get; set; }
    public string Name { get; set; }
    public decimal Quantity { get; set; }
    public UnitType Unit { get; set; }
    public decimal CostPrice { get; set; }
    public string? PaymentType { get; set; }
    public DateTime CreatedAt { get; set; }
}
