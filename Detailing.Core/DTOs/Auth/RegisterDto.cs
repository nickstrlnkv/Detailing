using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Auth;

public class RegisterDto
{
    public string Username { get; set; }
    public string Password { get; set; }

    public UserRole Role { get; set; } = UserRole.Worker;
}
