using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("system_settings")]
public partial class SystemSettings
{
    public int Id { get; set; }

    [Column("default_consumables_percent")]
    public decimal DefaultConsumablesPercent { get; set; } = 20m;

    [Column("default_worker_percent")]
    public decimal DefaultWorkerPercent { get; set; } = 35m;

    [Column("default_reserve_percent")]
    public decimal DefaultReservePercent { get; set; } = 10m;

    [Column("is_activated")]
    public bool IsActivated { get; set; }

    [Column("is_partners_configured")]
    public bool IsPartnersConfigured { get; set; }

    [Column("updated_at")]
    public DateTime? UpdatedAt { get; set; }
}
