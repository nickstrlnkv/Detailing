using Detailing.Core.DTOs.Settings;
using Detailing.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class SettingsController : ControllerBase
{
    private readonly ISystemSettingsService _settingsService;

    public SettingsController(ISystemSettingsService settingsService)
    {
        _settingsService = settingsService;
    }

    [HttpGet]
    public async Task<ActionResult<SystemSettingsDto>> Get()
    {
        var settings = await _settingsService.GetSettingsAsync();
        return Ok(settings);
    }

    [Authorize(Roles = "Owner,Admin")]
    [HttpPut]
    public async Task<ActionResult<SystemSettingsDto>> Update([FromBody] UpdateSystemSettingsDto dto)
    {
        try
        {
            var updated = await _settingsService.UpdateSettingsAsync(dto);
            return Ok(updated);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
