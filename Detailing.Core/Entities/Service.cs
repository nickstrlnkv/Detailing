namespace Detailing.Core.Entities;

public partial class Service
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public decimal BasePrice { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual ICollection<OrderService> Orderservices { get; set; } = new List<OrderService>();
}
