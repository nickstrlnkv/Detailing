using Detailing.Core.Enums;
namespace Detailing.Core.Entities;

public partial class User
{
    public int Id { get; set; }

    public string Username { get; set; } = null!;

    public string PasswordHash { get; set; } = null!;

    public UserRole Role { get; set; } = UserRole.Worker;

    public decimal? CommissionPercent { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual ICollection<OrderWorker> Orderworkers { get; set; } = new List<OrderWorker>();
}
