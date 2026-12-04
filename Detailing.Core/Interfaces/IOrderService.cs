using Detailing.Core.DTOs.Order;

namespace Detailing.Core.Interfaces;

public interface IOrderService
{
    Task<IEnumerable<OrderDto>> GetAllAsync();
    Task<OrderDto?> GetByIdAsync(int id);
    Task<OrderDto> CreateAsync(CreateOrderDto dto);
    Task<bool> UpdateAsync(int id, UpdateOrderDto dto);
    Task<bool> UpdateDetailsAsync(int orderId, UpdateOrderDetailsDto dto);
    Task<bool> UpdateWorkersAsync(int orderId, UpdateOrderWorkersDto dto);
    Task<bool> DeleteAsync(int id);
    Task<bool> AddInventoryUsageAsync(int orderId, AddInventoryToOrderDto dto);
    Task<bool> AddServicesToOrderAsync(int orderId, AddServicesToOrderDto dto);
    Task<bool> RemoveServiceFromOrderAsync(int orderId, int orderServiceId);
}
