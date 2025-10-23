namespace Detailing.Core.Entities;

public partial class ClientVehicle
{
    public int Id { get; set; }

    public int ClientId { get; set; }

    public string? CarManufacturer { get; set; }

    public string? CarModel { get; set; }

    public string? CarColor { get; set; }

    public string? VehicleRegistrationPlate { get; set; }

    public bool IsPrimary { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual Client Client { get; set; } = null!;

    public virtual ICollection<Order> Orders { get; set; } = new List<Order>();
}
