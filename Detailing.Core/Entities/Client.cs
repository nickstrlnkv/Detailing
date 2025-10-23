using Detailing.Core.Enums;

namespace Detailing.Core.Entities;


public partial class Client
{
    public int Id { get; set; }

    public string Name { get; set; } = null!;

    public string? PhoneNumber { get; set; }

    public string? CarManufacturer { get; set; }

    public string? CarModel { get; set; }

    public string? CarColor { get; set; }

    public string? VehicleRegistrationPlate { get; set; }

    public ClientSource? Source { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual ICollection<Order> Orders { get; set; } = new List<Order>();

    public virtual ICollection<ClientVehicle> Vehicles { get; set; } = new List<ClientVehicle>();
}
