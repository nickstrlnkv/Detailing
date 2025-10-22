using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.User;

public class UserDto
{
    public int Id { get; set; }
    public string Username { get; set; } = null!;
    public string? Name { get; set; }
    public UserRole Role { get; set; }
    public decimal? CommissionPercent { get; set; }
    public decimal? Balance { get; set; }
    public DateTime? CreatedAt { get; set; }
    public double? AverageRating { get; set; }
    public int? TotalRatings { get; set; }
}
