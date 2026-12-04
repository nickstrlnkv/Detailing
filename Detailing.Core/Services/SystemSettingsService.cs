using Detailing.Core.Data;
using Detailing.Core.DTOs.Settings;
using Detailing.Core.Entities;
using Detailing.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class SystemSettingsService : ISystemSettingsService
{
    private readonly DetailingDatabaseContext _context;

    public SystemSettingsService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<SystemSettingsDto> GetSettingsAsync()
    {
        var settings = await GetOrCreateEntityAsync();
        return MapToDto(settings);
    }

    public async Task<SystemSettingsDto> UpdateSettingsAsync(UpdateSystemSettingsDto dto)
    {
        if (dto.DefaultConsumablesPercent < 0 || dto.DefaultConsumablesPercent > 100)
            throw new ArgumentException("Процент на материалы должен быть от 0 до 100");
        if (dto.DefaultWorkerPercent < 0 || dto.DefaultWorkerPercent > 100)
            throw new ArgumentException("Процент зарплаты мастера должен быть от 0 до 100");
        if (dto.DefaultReservePercent < 0 || dto.DefaultReservePercent > 100)
            throw new ArgumentException("Процент в кубышку должен быть от 0 до 100");

        var settings = await GetOrCreateEntityAsync();
        settings.DefaultConsumablesPercent = dto.DefaultConsumablesPercent;
        settings.DefaultWorkerPercent = dto.DefaultWorkerPercent;
        settings.DefaultReservePercent = dto.DefaultReservePercent;
        settings.UpdatedAt = TransactionHelper.UtcNowUnspecified();

        await _context.SaveChangesAsync();
        return MapToDto(settings);
    }

    internal async Task<SystemSettings> GetOrCreateEntityAsync()
    {
        var settings = await _context.SystemSettings.FirstOrDefaultAsync();
        if (settings != null) return settings;

        settings = new SystemSettings
        {
            DefaultConsumablesPercent = 20m,
            DefaultWorkerPercent = 35m,
            DefaultReservePercent = 10m,
            IsActivated = false,
            IsPartnersConfigured = false,
            UpdatedAt = TransactionHelper.UtcNowUnspecified()
        };
        _context.SystemSettings.Add(settings);
        await _context.SaveChangesAsync();
        return settings;
    }

    private static SystemSettingsDto MapToDto(SystemSettings s) => new()
    {
        Id = s.Id,
        DefaultConsumablesPercent = s.DefaultConsumablesPercent,
        DefaultWorkerPercent = s.DefaultWorkerPercent,
        DefaultReservePercent = s.DefaultReservePercent,
        IsActivated = s.IsActivated,
        IsPartnersConfigured = s.IsPartnersConfigured,
        UpdatedAt = s.UpdatedAt
    };
}
