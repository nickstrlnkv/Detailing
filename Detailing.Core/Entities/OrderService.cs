using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("orderservices")]
public partial class OrderService
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public int ServiceId { get; set; }

    public decimal CustomPrice { get; set; }

    public virtual Order Order { get; set; } = null!;

    public virtual Service Service { get; set; } = null!;
}
