namespace Detailing.Core.Entities;

public partial class Service
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public decimal BasePrice { get; set; }

    public decimal? DefaultWorkerPercent { get; set; }

    public decimal? DefaultConsumablesPercent { get; set; }

    public string PartnerSplitMode { get; set; } = "Equal30";

    public decimal? P1Percent { get; set; }

    public decimal? P2Percent { get; set; }

    public decimal? P3Percent { get; set; }

    public decimal? ReservePercent { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual ICollection<OrderService> Orderservices { get; set; } = new List<OrderService>();
}
