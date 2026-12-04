using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("partners")]
public partial class Partner
{
    public int Id { get; set; }

    [Column("user_id")]
    public int? UserId { get; set; }

    [Column("display_name")]
    public string DisplayName { get; set; } = null!;

    [Column("default_share_percent")]
    public decimal DefaultSharePercent { get; set; } = 30m;

    [Column("balance")]
    public decimal Balance { get; set; }

    [Column("personal_debt_balance")]
    public decimal PersonalDebtBalance { get; set; }

    [Column("sort_order")]
    public int SortOrder { get; set; }

    [Column("is_active")]
    public bool IsActive { get; set; } = true;

    [Column("created_at")]
    public DateTime? CreatedAt { get; set; }

    public virtual User? User { get; set; }

    public virtual ICollection<PartnerTransaction> PartnerTransactions { get; set; } = new List<PartnerTransaction>();

    public virtual ICollection<PartnerPersonalExpense> PersonalExpenses { get; set; } = new List<PartnerPersonalExpense>();
}
