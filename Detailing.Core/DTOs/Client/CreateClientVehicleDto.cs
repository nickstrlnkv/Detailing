namespace Detailing.Core.DTOs.Client;

public class CreateClientVehicleDto
{
    public string? CarManufacturer { get; set; }
    public string? CarModel { get; set; }
    public string? CarColor { get; set; }
    public string? VehicleRegistrationPlate { get; set; }
    public bool IsPrimary { get; set; }
}
