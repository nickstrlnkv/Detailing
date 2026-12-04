using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("partner_transactions")]
public partial class PartnerTransaction
{
    public int Id { get; set; }

    [Column("partner_id")]
    public int PartnerId { get; set; }

    [Column("order_id")]
    public int? OrderId { get; set; }

    [Column("order_service_id")]
    public int? OrderServiceId { get; set; }

    [Column("amount")]
    public decimal Amount { get; set; }

    [Column("transaction_type")]
    public string TransactionType { get; set; } = null!; // "ProfitShare" | "Payout"

    [Column("payment_type")]
    public string? PaymentType { get; set; }

    [Column("description")]
    public string? Description { get; set; }

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }

    public virtual Partner Partner { get; set; } = null!;

    public virtual Order? Order { get; set; }

    public virtual OrderService? OrderService { get; set; }
}
