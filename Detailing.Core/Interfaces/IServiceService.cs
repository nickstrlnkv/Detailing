using Detailing.Core.Entities;
using Detailing.Core.DTOs;
namespace Detailing.Core.Interfaces;

public interface IServiceService
{
    IEnumerable<Service> GetAll();
    Service? GetById(int id);
    Service Create(CreateServiceDto dto);
    void Update(int id, UpdateServiceDto dto);
    void Delete(int id);
}
