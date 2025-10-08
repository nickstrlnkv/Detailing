namespace Detailing.Core.Entities;

public partial class InventoryItem
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public decimal? Quantity { get; set; }

    public string? Unit { get; set; }

    public decimal? CostPrice { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual ICollection<OrderInventoryUsage> Orderinventoryusages { get; set; } = new List<OrderInventoryUsage>();
}
