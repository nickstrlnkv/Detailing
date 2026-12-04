using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Fund;

public class FundAccountDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal Balance { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class FundTransactionDto
{
    public int Id { get; set; }
    public int FundId { get; set; }
    public string FundCode { get; set; } = string.Empty;
    public string FundName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string? PaymentType { get; set; }
    public int? OrderId { get; set; }
    public string? Description { get; set; }
    public DateTime? CreatedAt { get; set; }
}

public class SpendFromFundDto
{
    public string FundCode { get; set; } = string.Empty; // "Reserve" | "ConsumablesAndRent"
    public decimal Amount { get; set; }
    public string Category { get; set; } = string.Empty; // "ReserveExpense" | "Rent" | "Utilities" | "Consumables"
    public PaymentType? PaymentType { get; set; }
    public string? Description { get; set; }
}
