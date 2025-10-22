namespace Detailing.Core.Entities;

public class WorkerRating
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int WorkerId { get; set; }
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime? CreatedAt { get; set; }

    public virtual Order Order { get; set; } = null!;
    public virtual User Worker { get; set; } = null!;
}
