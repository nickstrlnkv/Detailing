namespace Detailing.Core.DTOs.Balance;

public class CalculateMonthResultDto
{
    public int TotalWorkersPaid { get; set; }
    public decimal TotalAmountPaid { get; set; }
    public List<SalaryPaymentDetailDto> Payments { get; set; } = new();
    public bool BalancesReset { get; set; }
}

public class SalaryPaymentDetailDto
{
    public int UserId { get; set; }
    public string Username { get; set; } = null!;
    public string? Name { get; set; }
    public decimal Amount { get; set; }
    public bool Success { get; set; }
    public string? ErrorMessage { get; set; }
}

