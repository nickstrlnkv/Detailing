using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("orderworkers")]
public partial class OrderWorker
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public int UserId { get; set; }

    public decimal? CommissionPercent { get; set; }

    public decimal? EarnedAmount { get; set; }

    public virtual Order Order { get; set; } = null!;

    public virtual User User { get; set; } = null!;
}
