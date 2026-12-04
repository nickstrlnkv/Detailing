using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Order;

public class OrderDto
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string ClientName { get; set; } = string.Empty;
    public string? ClientPhone { get; set; }
    public string? CarManufacturer { get; set; }
    public string? CarModel { get; set; }
    public string? CarColor { get; set; }
    public string? VehicleRegistrationPlate { get; set; }
    public OrderStatus Status { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal TotalCost { get; set; }
    public decimal Profit { get; set; }
    public decimal WorkerSalary { get; set; }
    public decimal ConsumablesTotal { get; set; }
    public decimal ReserveTotal { get; set; }
    public decimal Partner1Total { get; set; }
    public decimal Partner2Total { get; set; }
    public decimal Partner3Total { get; set; }
    public string? PaymentType { get; set; }
    public decimal? AcquiringFee { get; set; }
    public decimal? OverheadAmount { get; set; }
    public decimal? ManualConsumablesCost { get; set; }
    public DateTime OrderDate { get; set; }
    public DateTime? CompletedAt { get; set; }
    public List<OrderWorkerDto> Workers { get; set; } = new();
    public List<OrderServiceDetailDto> Services { get; set; } = new();
    public List<OrderInventoryUsageDetailDto> InventoryUsages { get; set; } = new();
}
