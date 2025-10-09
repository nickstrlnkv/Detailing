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
        var service = new Service
        {
            Name = dto.Name,
            BasePrice = dto.BasePrice,
        };

        _context.Services.Add(service);
        _context.SaveChanges();

        return service;

    }

    public void Update(int id, UpdateServiceDto dto)
    {
        var service = _context.Services.Find(id);
        if (service == null) throw new Exception("Service not found");

        service.Name = dto.Name;
        service.BasePrice = dto.BasePrice;

        _context.SaveChanges();
    }

    public void Delete(int id)
    {
        var service = _context.Services.Find(id);
        if (service == null) throw new Exception("Service not found");

        _context.Services.Remove(service);
        _context.SaveChanges();
    }
}
