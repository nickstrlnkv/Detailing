namespace Detailing.Core.DTOs.Order;

public class OrderServiceDetailDto
{
    public int Id { get; set; }
    public int ServiceId { get; set; }
    public string ServiceName { get; set; } = null!;
    public decimal CustomPrice { get; set; }
}
