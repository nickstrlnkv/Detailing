using System.ComponentModel.DataAnnotations.Schema;
using Detailing.Core.Enums;

namespace Detailing.Core.Entities;

public partial class Balance
{
    public int Id { get; set; }

    [Column("payment_type")]
    public string PaymentType { get; set; } = null!;

    [Column("amount")]
    public decimal Amount { get; set; }

    [Column("acquiring_fee_percent")]
    public decimal AcquiringFeePercent { get; set; }

    [Column("updated_at")]
    public DateTime? UpdatedAt { get; set; }

    public virtual ICollection<BalanceTransaction> BalanceTransactions { get; set; } = new List<BalanceTransaction>();
}
