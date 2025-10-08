namespace Detailing.Core.Entities;

public partial class MonthlyInventoryUsage
{
    public DateOnly? Month { get; set; }

    public int? InventoryItemId { get; set; }

    public string? InventoryItemName { get; set; }

    public decimal? TotalUsed { get; set; }
}
