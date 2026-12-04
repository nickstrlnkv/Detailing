using Detailing.Api.Helpers;
using Detailing.Core.Data;
using Detailing.Core.DTOs.Auth;
using Detailing.Core.DTOs.Partner;
using Detailing.Core.DTOs.Settings;
using Detailing.Core.Interfaces;
using Detailing.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Api.Controllers;

[AllowAnonymous]
[ApiController]
[Route("api/[controller]")]
public class SetupController : ControllerBase
{
    private readonly DetailingDatabaseContext _context;
    private readonly IPartnerService _partnerService;
    private readonly ISystemSettingsService _settingsService;
    private readonly ActivationService _activationService;
    private readonly IConfiguration _config;

    public SetupController(
        DetailingDatabaseContext context,
        IPartnerService partnerService,
        ISystemSettingsService settingsService,
        ActivationService activationService,
        IConfiguration config)
    {
        _context = context;
        _partnerService = partnerService;
        _settingsService = settingsService;
        _activationService = activationService;
        _config = config;
    }

    [HttpGet("status")]
    public async Task<ActionResult<AppSetupStatusDto>> GetStatus()
    {
        var settings = await _settingsService.GetSettingsAsync();
        var partners = await _partnerService.GetAllAsync();

        bool isActivated = settings.IsActivated || _activationService.IsActivated();

        return Ok(new AppSetupStatusDto
        {
            IsActivated = isActivated,
            IsPartnersConfigured = settings.IsPartnersConfigured,
            DefaultConsumablesPercent = settings.DefaultConsumablesPercent,
            DefaultWorkerPercent = settings.DefaultWorkerPercent,
            DefaultReservePercent = settings.DefaultReservePercent,
            Partners = partners
        });
    }

    [HttpPost("complete")]
    public async Task<ActionResult<AuthResponseDto>> Complete([FromBody] CompleteInitialAppSetupDto dto)
    {
        var currentSettings = await _context.SystemSettings.FirstOrDefaultAsync();
        if (currentSettings != null && currentSettings.IsActivated && currentSettings.IsPartnersConfigured)
        {
            return BadRequest(new { message = "Первоначальная настройка уже выполнена" });
        }

        if (!_activationService.ValidateKey(dto.ActivationKey))
        {
            return BadRequest(new { message = "Неверный ключ активации" });
        }

        try
        {
            await _settingsService.UpdateSettingsAsync(new UpdateSystemSettingsDto
            {
                DefaultConsumablesPercent = dto.DefaultConsumablesPercent,
                DefaultWorkerPercent = dto.DefaultWorkerPercent,
                DefaultReservePercent = dto.DefaultReservePercent
            });

            await _partnerService.CompleteInitialSetupAsync(new InitialPartnerSetupDto
            {
                Partners = dto.Partners
            });

            _activationService.ActivateWithKey(dto.ActivationKey);

            var settingsEntity = await _context.SystemSettings.FirstAsync();
            settingsEntity.IsActivated = true;
            await _context.SaveChangesAsync();

            var firstPartner = await _context.Partners
                .Include(p => p.User)
                .OrderBy(p => p.SortOrder)
                .FirstAsync();

            var user = firstPartner.User
                ?? throw new InvalidOperationException("Не удалось создать пользователя для первого партнёра");

            var token = JwtTokenGenerator.Generate(user, _config);
            return Ok(new AuthResponseDto
            {
                Token = token,
                UserId = user.Id,
                Username = user.Username,
                Role = user.Role.ToString()
            });
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
