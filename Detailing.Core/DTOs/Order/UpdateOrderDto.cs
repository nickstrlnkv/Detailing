using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Order;

public class UpdateOrderDto
{
    public OrderStatus Status { get; set; }
    public List<int>? ServiceIds { get; set; }
    public List<int>? WorkerIds { get; set; }
}
