using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Client;

public class CreateClientDto
{
    public string Name { get; set; } = null!;
    public string? PhoneNumber { get; set; }
    public string? CarManufacturer { get; set; }
    public string? CarModel { get; set; }
    public string? CarColor { get; set; }
    public string? VehicleRegistrationPlate { get; set; }
    public ClientSource? Source { get; set; }
    public List<CreateClientVehicleDto>? AdditionalVehicles { get; set; }
}
