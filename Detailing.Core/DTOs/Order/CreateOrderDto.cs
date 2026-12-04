namespace Detailing.Core.DTOs.Order;

public class CreateOrderDto
{
    public int ClientId { get; set; }
    public int? VehicleId { get; set; }
    public List<OrderServiceDto> Services { get; set; } = new();
    public List<int>? WorkerIds { get; set; }
    public decimal? OverheadAmount { get; set; }
}

public class OrderServiceDto
{
    public int? OrderServiceId { get; set; }
    public int ServiceId { get; set; }
    public decimal? CustomPrice { get; set; }
    public decimal? ConsumablesPercent { get; set; }
    public decimal? ConsumablesCost { get; set; }
    public bool IsManualConsumables { get; set; }
    public decimal? TotalWorkerPercent { get; set; }
    public string? WorkerSplitMode { get; set; } // "Equal" | "Manual"
    public List<OrderServiceWorkerDto>? Workers { get; set; }
    public decimal? P1Percent { get; set; }
    public decimal? P2Percent { get; set; }
    public decimal? P3Percent { get; set; }
    public decimal? ReservePercent { get; set; }
}

public class OrderServiceWorkerDto
{
    public int UserId { get; set; }
    public decimal? CommissionPercent { get; set; }
    public string? PaymentType { get; set; } // "Percent" | "Fixed"
    public decimal? FixedAmount { get; set; }
}
