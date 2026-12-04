using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Detailing.Core.Entities;
using Microsoft.IdentityModel.Tokens;

namespace Detailing.Api.Helpers;

public static class JwtTokenGenerator
{
    public static string Generate(User user, IConfiguration config)
    {
        var key = Encoding.UTF8.GetBytes(config["JWT:Key"]!);
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, user.Role.ToString())
        };

        var creds = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            config["Jwt:Issuer"],
            config["Jwt:Audience"],
            claims,
            expires: DateTime.UtcNow.AddMinutes(double.Parse(config["Jwt:ExpiresInMinutes"]!)),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
