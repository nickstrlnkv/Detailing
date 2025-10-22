namespace Detailing.Core.DTOs.WorkerRating;

public class CreateWorkerRatingDto
{
    public int OrderId { get; set; }
    public int WorkerId { get; set; }
    public int Rating { get; set; }
    public string? Comment { get; set; }
}
