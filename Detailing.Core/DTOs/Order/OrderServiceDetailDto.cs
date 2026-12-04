namespace Detailing.Core.DTOs.Order;

public class OrderServiceDetailDto
{
    public int Id { get; set; }
    public int ServiceId { get; set; }
    public string ServiceName { get; set; } = null!;
    public decimal CustomPrice { get; set; }
    public decimal ConsumablesPercent { get; set; }
    public decimal ConsumablesCost { get; set; }
    public bool IsManualConsumables { get; set; }
    public decimal AcquiringFeeAmount { get; set; }
    public decimal TotalWorkerPercent { get; set; }
    public string WorkerSplitMode { get; set; } = "Equal";
    public decimal P1Percent { get; set; }
    public decimal P2Percent { get; set; }
    public decimal P3Percent { get; set; }
    public decimal ReservePercent { get; set; }
    public decimal P1Amount { get; set; }
    public decimal P2Amount { get; set; }
    public decimal P3Amount { get; set; }
    public decimal ReserveAmount { get; set; }
    public List<OrderWorkerDto> Workers { get; set; } = new();
}
