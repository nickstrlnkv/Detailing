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
    public int ServiceId { get; set; }
    public decimal? CustomPrice { get; set; }
}
