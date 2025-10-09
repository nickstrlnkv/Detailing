namespace Detailing.Core.DTOs;

public class CreateServiceDto
{
    public string Name { get; set; } = null!;
    public decimal BasePrice { get; set; }
}
