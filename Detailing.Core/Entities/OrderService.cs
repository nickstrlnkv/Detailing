using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("orderservices")]
public partial class OrderService
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public int ServiceId { get; set; }

    public decimal CustomPrice { get; set; }

    public decimal ConsumablesPercent { get; set; } = 20m;

    public decimal ConsumablesCost { get; set; }

    public bool IsManualConsumables { get; set; }

    public decimal AcquiringFeeAmount { get; set; }

    public decimal TotalWorkerPercent { get; set; } = 35m;

    public string WorkerSplitMode { get; set; } = "Equal";

    public decimal P1Percent { get; set; } = 30m;

    public decimal P2Percent { get; set; } = 30m;

    public decimal P3Percent { get; set; } = 30m;

    public decimal ReservePercent { get; set; } = 10m;

    public decimal P1Amount { get; set; }

    public decimal P2Amount { get; set; }

    public decimal P3Amount { get; set; }

    public decimal ReserveAmount { get; set; }

    public virtual Order Order { get; set; } = null!;

    public virtual Service Service { get; set; } = null!;

    public virtual ICollection<OrderWorker> OrderWorkers { get; set; } = new List<OrderWorker>();
}
