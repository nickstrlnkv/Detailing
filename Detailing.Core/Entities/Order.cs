using System.ComponentModel.DataAnnotations.Schema;
using Detailing.Core.Enums;
namespace Detailing.Core.Entities;

public partial class Order
{
    public int Id { get; set; }

    public int ClientId { get; set; }

    public int? VehicleId { get; set; }

    public DateTime? OrderDate { get; set; }

    public decimal? TotalAmount { get; set; }

    public decimal? TotalCost { get; set; }

    public decimal? Profit { get; set; }

    [Column("payment_type")]
    public string? PaymentType { get; set; }

    [Column("acquiring_fee")]
    public decimal? AcquiringFee { get; set; }

    [Column("overhead_amount")]
    public decimal? OverheadAmount { get; set; }

    [Column("manual_consumables_cost")]
    public decimal? ManualConsumablesCost { get; set; }

    public virtual Client Client { get; set; } = null!;

    public virtual ClientVehicle? Vehicle { get; set; }

    [Column("status")]
    public OrderStatus Status { get; set; } = OrderStatus.Created;

    [Column("completed_at")]
    public DateTime? CompletedAt { get; set; }

    public virtual ICollection<OrderInventoryUsage> Orderinventoryusages { get; set; } = new List<OrderInventoryUsage>();

    public virtual ICollection<OrderService> Orderservices { get; set; } = new List<OrderService>();

    public virtual ICollection<OrderWorker> Orderworkers { get; set; } = new List<OrderWorker>();

    public virtual ICollection<BalanceTransaction> BalanceTransactions { get; set; } = new List<BalanceTransaction>();
}
