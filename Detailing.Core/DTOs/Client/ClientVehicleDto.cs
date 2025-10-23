namespace Detailing.Core.DTOs.Client;

public class ClientVehicleDto
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public string? CarManufacturer { get; set; }
    public string? CarModel { get; set; }
    public string? CarColor { get; set; }
    public string? VehicleRegistrationPlate { get; set; }
    public bool IsPrimary { get; set; }
    public DateTime? CreatedAt { get; set; }
}
