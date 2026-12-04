namespace Detailing.Core.DTOs.Order;

public class OrderWorkerDto
{
    public int Id { get; set; }
    public int? OrderServiceId { get; set; }
    public int UserId { get; set; }
    public string Username { get; set; } = null!;
    public string? Name { get; set; }
    public decimal? CommissionPercent { get; set; }
    public decimal? EarnedAmount { get; set; }
    public string? PaymentType { get; set; } // "Percent" или "Fixed"
    public decimal? FixedAmount { get; set; }
}
