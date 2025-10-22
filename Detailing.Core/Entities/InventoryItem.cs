using System.ComponentModel.DataAnnotations.Schema;
using Detailing.Core.Enums;

namespace Detailing.Core.Entities;

public partial class InventoryItem
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public decimal? Quantity { get; set; }

    public UnitType Unit { get; set; }

    public decimal CostPrice { get; set; }

    [Column("payment_type")]
    public string? PaymentType { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual ICollection<OrderInventoryUsage> Orderinventoryusages { get; set; } = new List<OrderInventoryUsage>();
}
