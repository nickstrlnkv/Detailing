namespace Detailing.Core.Entities;

public partial class TopWorker
{
    public int? UserId { get; set; }

    public string? Username { get; set; }

    public string? Role { get; set; }

    public long? OrdersCompleted { get; set; }

    public decimal? TotalEarned { get; set; }
}
