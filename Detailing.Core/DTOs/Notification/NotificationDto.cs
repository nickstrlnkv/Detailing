namespace Detailing.Core.DTOs.Notification;

public class NotificationDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int? OrderId { get; set; }
    public string Title { get; set; } = null!;
    public string Message { get; set; } = null!;
    public bool IsRead { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateNotificationDto
{
    public int UserId { get; set; }
    public int? OrderId { get; set; }
    public string Title { get; set; } = null!;
    public string Message { get; set; } = null!;
}

public class MarkAsReadDto
{
    public List<int> NotificationIds { get; set; } = new();
}
