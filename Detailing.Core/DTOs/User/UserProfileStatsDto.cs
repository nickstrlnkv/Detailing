namespace Detailing.Core.DTOs.User;

public class UserProfileStatsDto
{
    public int UserId { get; set; }
    public string Username { get; set; } = null!;
    public string Role { get; set; } = null!;
    public decimal? CommissionPercent { get; set; }
    public int TotalOrders { get; set; }
    public decimal TotalEarned { get; set; }
    public List<UserOrderDto> Orders { get; set; } = new();
}

public class UserOrderDto
{
    public int OrderId { get; set; }
    public string ClientName { get; set; } = null!;
    public string Status { get; set; } = null!;
    public string? CarInfo { get; set; }
    public string? VehicleRegistrationPlate { get; set; }
    public DateTime OrderDate { get; set; }
    public decimal EarnedAmount { get; set; }
    public List<string> Services { get; set; } = new();
}
