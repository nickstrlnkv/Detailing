using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("training_incomes")]
public partial class TrainingIncome
{
    public int Id { get; set; }

    [Column("amount")]
    public decimal Amount { get; set; }

    [Column("payment_type")]
    public string PaymentType { get; set; } = "SettlementAccount";

    [Column("target_category")]
    public string TargetCategory { get; set; } = null!; // "Rent" | "Utilities" | "Consumables"

    [Column("description")]
    public string? Description { get; set; }

    [Column("training_date")]
    public DateTime TrainingDate { get; set; }

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }
}
