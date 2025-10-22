namespace Detailing.Core.DTOs.WorkerRating;

public class WorkerRatingDto
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int WorkerId { get; set; }
    public string WorkerUsername { get; set; } = null!;
    public int Rating { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }
}
