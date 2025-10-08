using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("orderinventoryusage")]
public partial class OrderInventoryUsage
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public int InventoryItemId { get; set; }

    public decimal QuantityUsed { get; set; }

    public virtual InventoryItem InventoryItem { get; set; } = null!;

    public virtual Order Order { get; set; } = null!;
}
