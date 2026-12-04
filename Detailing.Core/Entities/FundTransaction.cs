using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("fund_transactions")]
public partial class FundTransaction
{
    public int Id { get; set; }

    [Column("fund_id")]
    public int FundId { get; set; }

    [Column("amount")]
    public decimal Amount { get; set; }

    [Column("transaction_type")]
    public string TransactionType { get; set; } = null!; // "Income" | "Expense"

    [Column("category")]
    public string Category { get; set; } = null!; // "Consumables" | "Rent" | "Utilities" | "ReserveExpense" | "Training" | "PersonalReimbursement"

    [Column("payment_type")]
    public string? PaymentType { get; set; }

    [Column("order_id")]
    public int? OrderId { get; set; }

    [Column("description")]
    public string? Description { get; set; }

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }

    public virtual FundAccount Fund { get; set; } = null!;

    public virtual Order? Order { get; set; }
}
