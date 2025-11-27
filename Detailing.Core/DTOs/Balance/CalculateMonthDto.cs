using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Balance;

public class CalculateMonthDto
{
    public PaymentType PaymentType { get; set; } // Оставлено для обратной совместимости
    public string? Description { get; set; }
    public bool ResetBalancesAfterPayment { get; set; } = true;
    public List<BalanceSourceDto>? BalanceSources { get; set; } // Новый способ - список счетов с суммами
}

public class BalanceSourceDto
{
    public PaymentType PaymentType { get; set; }
    public decimal Amount { get; set; }
}

