using Detailing.Core.Enums;

namespace Detailing.Core.Data;

public class CreateInventoryItemDto
{
    public string Name { get; set; } = null!;
    public decimal Quantity { get; set; }
    public UnitType Unit { get; set; }
    public decimal CostPrice { get; set; }
}
