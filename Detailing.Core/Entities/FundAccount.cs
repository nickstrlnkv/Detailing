using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

[Table("fund_accounts")]
public partial class FundAccount
{
    public int Id { get; set; }

    [Column("code")]
    public string Code { get; set; } = null!; // "Reserve" | "ConsumablesAndRent"

    [Column("name")]
    public string Name { get; set; } = null!;

    [Column("balance")]
    public decimal Balance { get; set; }

    [Column("updated_at")]
    public DateTime? UpdatedAt { get; set; }

    public virtual ICollection<FundTransaction> Transactions { get; set; } = new List<FundTransaction>();
}
