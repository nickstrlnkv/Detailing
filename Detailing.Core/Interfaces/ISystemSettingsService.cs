using Detailing.Core.DTOs.Settings;

namespace Detailing.Core.Interfaces;

public interface ISystemSettingsService
{
    Task<SystemSettingsDto> GetSettingsAsync();
    Task<SystemSettingsDto> UpdateSettingsAsync(UpdateSystemSettingsDto dto);
}
