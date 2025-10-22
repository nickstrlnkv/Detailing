using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Balance;

public class BalanceDto
{
    public int Id { get; set; }
    public string PaymentType { get; set; } = null!;
    public decimal Amount { get; set; }
    public decimal AcquiringFeePercent { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
