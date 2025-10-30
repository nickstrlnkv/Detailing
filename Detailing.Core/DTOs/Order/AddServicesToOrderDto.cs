namespace Detailing.Core.DTOs.Order;

public class AddServicesToOrderDto
{
    public List<OrderServiceDto> Services { get; set; } = new();
}
