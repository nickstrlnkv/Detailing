using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("orderworkers")]
public partial class OrderWorker
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public int? OrderServiceId { get; set; }

    public int UserId { get; set; }

    public decimal? CommissionPercent { get; set; }

    public decimal? EarnedAmount { get; set; }

    [Column("payment_type")]
    public string? PaymentType { get; set; } // "Percent" или "Fixed"

    [Column("fixed_amount")]
    public decimal? FixedAmount { get; set; }

    public virtual Order Order { get; set; } = null!;

    public virtual OrderService? OrderService { get; set; }

    public virtual User User { get; set; } = null!;
}
