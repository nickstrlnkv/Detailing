namespace Detailing.Core.Entities;

public partial class MonthlyStat
{
    public DateOnly? Month { get; set; }

    public long? TotalOrders { get; set; }

    public long? UniqueClients { get; set; }

    public decimal? TotalRevenue { get; set; }

    public decimal? TotalCost { get; set; }

    public decimal? TotalProfit { get; set; }
}
