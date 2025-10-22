using System.ComponentModel.DataAnnotations.Schema;
using Detailing.Core.Enums;

namespace Detailing.Core.Entities;

public partial class BalanceTransaction
{
    public int Id { get; set; }

    public int BalanceId { get; set; }

    [Column("payment_type")]
    public string PaymentType { get; set; } = null!;

    public decimal Amount { get; set; }

    public string TransactionType { get; set; } = null!; // "Income", "Expense", "SalaryPayment"

    public string? Description { get; set; }

    public int? UserId { get; set; } // For salary payments

    public int? OrderId { get; set; } // For order-related transactions

    public DateTime? CreatedAt { get; set; }

    public virtual Balance Balance { get; set; } = null!;

    public virtual User? User { get; set; }

    public virtual Order? Order { get; set; }
}
