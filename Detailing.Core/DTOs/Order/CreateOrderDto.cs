namespace Detailing.Core.DTOs.Order;

public class CreateOrderDto
{
    public int ClientId { get; set; }
    public List<int> ServiceIds { get; set; } = new();
    public List<int>? WorkerIds { get; set; }
}
