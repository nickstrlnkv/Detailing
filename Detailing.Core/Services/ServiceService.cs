using Detailing.Core.Entities;
using Detailing.Core.DTOs;
using Detailing.Core.Interfaces;
using Detailing.Core.Services;
using Detailing.Core.Data;

namespace Detailing.Core.Services;

public class ServiceService : IServiceService
{
    private readonly DetailingDatabaseContext _context;

    public ServiceService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public IEnumerable<Service> GetAll() => _context.Services.ToList();

    public Service? GetById(int id) => _context.Services.Find(id);

    public Service Create(CreateServiceDto dto)
    {
        ValidatePartnerSplit(dto.PartnerSplitMode, dto.P1Percent, dto.P2Percent, dto.P3Percent, dto.ReservePercent);

        var service = new Service
        {
            Name = dto.Name,
            BasePrice = dto.BasePrice,
            DefaultWorkerPercent = dto.DefaultWorkerPercent,
            DefaultConsumablesPercent = dto.DefaultConsumablesPercent,
            PartnerSplitMode = string.IsNullOrWhiteSpace(dto.PartnerSplitMode) ? "Equal30" : dto.PartnerSplitMode,
            P1Percent = dto.P1Percent,
            P2Percent = dto.P2Percent,
            P3Percent = dto.P3Percent,
            ReservePercent = dto.ReservePercent
        };

        _context.Services.Add(service);
        _context.SaveChanges();

        return service;
    }

    public void Update(int id, UpdateServiceDto dto)
    {
        var service = _context.Services.Find(id);
        if (service == null) throw new Exception("Service not found");

        ValidatePartnerSplit(dto.PartnerSplitMode, dto.P1Percent, dto.P2Percent, dto.P3Percent, dto.ReservePercent);

        service.Name = dto.Name;
        service.BasePrice = dto.BasePrice;
        service.DefaultWorkerPercent = dto.DefaultWorkerPercent;
        service.DefaultConsumablesPercent = dto.DefaultConsumablesPercent;
        service.PartnerSplitMode = string.IsNullOrWhiteSpace(dto.PartnerSplitMode) ? "Equal30" : dto.PartnerSplitMode;
        service.P1Percent = dto.P1Percent;
        service.P2Percent = dto.P2Percent;
        service.P3Percent = dto.P3Percent;
        service.ReservePercent = dto.ReservePercent;

        _context.SaveChanges();
    }

    private static void ValidatePartnerSplit(
        string? splitMode,
        decimal? p1,
        decimal? p2,
        decimal? p3,
        decimal? reserve)
    {
        if (splitMode != "Custom") return;

        var total = (p1 ?? 0m) + (p2 ?? 0m) + (p3 ?? 0m) + (reserve ?? 0m);
        if (Math.Abs(total - 100m) > 0.01m)
        {
            throw new ArgumentException("Сумма долей партнёров и кубышки должна быть равна 100%");
        }
    }

    public void Delete(int id)
    {
        var service = _context.Services.Find(id);
        if (service == null) throw new Exception("Service not found");

        _context.Services.Remove(service);
        _context.SaveChanges();
    }
}
