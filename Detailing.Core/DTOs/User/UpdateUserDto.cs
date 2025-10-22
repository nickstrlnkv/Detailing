using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.User;

public class UpdateUserDto
{
    public string? Username { get; set; }
    public string? Name { get; set; }
    public string? Password { get; set; }
    public UserRole? Role { get; set; }
    public decimal? CommissionPercent { get; set; }
}
