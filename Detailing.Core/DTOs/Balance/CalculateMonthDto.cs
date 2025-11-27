using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Balance;

public class CalculateMonthDto
{
    public PaymentType PaymentType { get; set; }
    public string? Description { get; set; }
    public bool ResetBalancesAfterPayment { get; set; } = true;
}

