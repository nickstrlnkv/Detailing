using Detailing.Core.DTOs.Notification;
using Detailing.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationController : ControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationController(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    [HttpGet("user/{userId}")]
    public async Task<IActionResult> GetUserNotifications(int userId)
    {
        // Проверяем, что пользователь запрашивает свои уведомления
        var currentUserIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier);
        if (currentUserIdClaim == null)
            return Unauthorized();

        var currentUserId = int.Parse(currentUserIdClaim.Value);
        var currentUserRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

        // Только сам пользователь или админ/владелец могут видеть уведомления
        if (currentUserId != userId && currentUserRole != "Admin" && currentUserRole != "Owner")
            return Forbid();

        var notifications = await _notificationService.GetUserNotificationsAsync(userId);
        return Ok(notifications);
    }

    [HttpGet("user/{userId}/unread-count")]
    public async Task<IActionResult> GetUnreadCount(int userId)
    {
        var currentUserIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier);
        if (currentUserIdClaim == null)
            return Unauthorized();

        var currentUserId = int.Parse(currentUserIdClaim.Value);
        if (currentUserId != userId)
            return Forbid();

        var count = await _notificationService.GetUnreadCountAsync(userId);
        return Ok(new { unreadCount = count });
    }

    [HttpPost]
    [Authorize(Roles = "Owner,Admin")]
    public async Task<IActionResult> Create(CreateNotificationDto dto)
    {
        var notification = await _notificationService.CreateAsync(dto);
        return CreatedAtAction(nameof(GetUserNotifications), new { userId = dto.UserId }, notification);
    }

    [HttpPut("{id}/mark-read")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        var success = await _notificationService.MarkAsReadAsync(id);
        if (!success)
            return NotFound();

        return NoContent();
    }

    [HttpPut("mark-multiple-read")]
    public async Task<IActionResult> MarkMultipleAsRead([FromBody] MarkAsReadDto dto)
    {
        var success = await _notificationService.MarkMultipleAsReadAsync(dto.NotificationIds);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var success = await _notificationService.DeleteAsync(id);
        if (!success)
            return NotFound();

        return NoContent();
    }
}
