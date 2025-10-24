using System.ComponentModel.DataAnnotations.Schema;

namespace Detailing.Core.Entities;

public class Notification
{
    public int Id { get; set; }

    [Column("user_id")]
    public int UserId { get; set; }

    [Column("order_id")]
    public int? OrderId { get; set; }

    [Column("title")]
    public string Title { get; set; } = null!;

    [Column("message")]
    public string Message { get; set; } = null!;

    [Column("is_read")]
    public bool IsRead { get; set; } = false;

    [Column("created_at")]
    public DateTime CreatedAt { get; set; }

    public virtual User User { get; set; } = null!;
    public virtual Order? Order { get; set; }
}
