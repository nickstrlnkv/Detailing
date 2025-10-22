using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.User;

public class CreateUserDto
{
    public string Username { get; set; } = null!;
    public string? Name { get; set; }
    public string Password { get; set; } = null!;
    public UserRole Role { get; set; } = UserRole.Worker;
    public decimal? CommissionPercent { get; set; }
}
