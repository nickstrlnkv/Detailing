using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("partner_personal_expenses")]
public partial class PartnerPersonalExpense
{
    public int Id { get; set; }

    [Column("partner_id")]
    public int PartnerId { get; set; }

    [Column("amount")]
    public decimal Amount { get; set; }

    [Column("description")]
    public string? Description { get; set; }

    [Column("expense_date")]
    public DateTime ExpenseDate { get; set; }

    [Column("is_reimbursed")]
    public bool IsReimbursed { get; set; }

    [Column("reimbursed_at")]
    public DateTime? ReimbursedAt { get; set; }

    [Column("reimbursed_payment_type")]
    public string? ReimbursedPaymentType { get; set; }

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }

    public virtual Partner Partner { get; set; } = null!;
}
