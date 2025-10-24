using Detailing.Core.DTOs.Notification;

namespace Detailing.Core.Interfaces;

public interface INotificationService
{
    Task<IEnumerable<NotificationDto>> GetUserNotificationsAsync(int userId);
    Task<int> GetUnreadCountAsync(int userId);
    Task<NotificationDto> CreateAsync(CreateNotificationDto dto);
    Task<bool> MarkAsReadAsync(int notificationId);
    Task<bool> MarkMultipleAsReadAsync(List<int> notificationIds);
    Task<bool> DeleteAsync(int notificationId);
}
