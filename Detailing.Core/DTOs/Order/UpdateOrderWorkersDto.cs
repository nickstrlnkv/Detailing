namespace Detailing.Core.DTOs.Order;

public class UpdateOrderWorkersDto
{
    public List<OrderWorkerUpdateDto> Workers { get; set; } = new();
}

public class OrderWorkerUpdateDto
{
    public int UserId { get; set; }
    public decimal? CommissionPercent { get; set; }
    public string? PaymentType { get; set; } // "Percent" или "Fixed"
    public decimal? FixedAmount { get; set; }
}
