namespace Detailing.Core.DTOs.Settings;

public class SystemSettingsDto
{
    public int Id { get; set; }
    public decimal DefaultConsumablesPercent { get; set; }
    public decimal DefaultWorkerPercent { get; set; }
    public decimal DefaultReservePercent { get; set; }
    public bool IsActivated { get; set; }
    public bool IsPartnersConfigured { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class UpdateSystemSettingsDto
{
    public decimal DefaultConsumablesPercent { get; set; }
    public decimal DefaultWorkerPercent { get; set; }
    public decimal DefaultReservePercent { get; set; }
}
