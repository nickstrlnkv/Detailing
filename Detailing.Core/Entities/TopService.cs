namespace Detailing.Core.Entities;

public partial class TopService
{
    public int? ServiceId { get; set; }

    public string? ServiceName { get; set; }

    public long? TimesUsed { get; set; }

    public decimal? TotalRevenue { get; set; }
}
