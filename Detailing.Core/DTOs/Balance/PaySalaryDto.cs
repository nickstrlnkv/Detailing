using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Balance;

public class PaySalaryDto
{
    public int UserId { get; set; }
    public decimal Amount { get; set; }
    public PaymentType PaymentType { get; set; }
    public string? Description { get; set; }
}
