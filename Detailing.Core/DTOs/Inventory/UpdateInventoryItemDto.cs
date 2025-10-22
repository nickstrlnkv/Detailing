using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Inventory;

public class UpdateInventoryItemDto
{
    public string Name { get; set; } = null!;
    public decimal Quantity { get; set; }
    public UnitType Unit { get; set; }
    public decimal CostPrice { get; set; }
    public string? PaymentType { get; set; }
}
