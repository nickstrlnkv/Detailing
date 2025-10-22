using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Balance;

public class BalanceTransactionDto
{
    public int Id { get; set; }
    public int BalanceId { get; set; }
    public string PaymentType { get; set; } = null!;
    public decimal Amount { get; set; }
    public string TransactionType { get; set; } = null!;
    public string? Description { get; set; }
    public int? UserId { get; set; }
    public string? Username { get; set; }
    public string? Name { get; set; }
    public int? OrderId { get; set; }
    public DateTime? CreatedAt { get; set; }
}
