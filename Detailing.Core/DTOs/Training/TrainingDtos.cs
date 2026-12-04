using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Training;

public class TrainingIncomeDto
{
    public int Id { get; set; }
    public decimal Amount { get; set; }
    public string PaymentType { get; set; } = "SettlementAccount";
    public string TargetCategory { get; set; } = string.Empty;
    public string? Description { get; set; }
    public DateTime TrainingDate { get; set; }
    public DateTime? CreatedAt { get; set; }
}

public class CreateTrainingIncomeDto
{
    public decimal Amount { get; set; }
    public PaymentType PaymentType { get; set; } = PaymentType.SettlementAccount;
    public string TargetCategory { get; set; } = "Rent"; // "Rent" | "Utilities" | "Consumables"
    public string? Description { get; set; }
    public DateTime? TrainingDate { get; set; }
}
