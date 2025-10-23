using Detailing.Core.Data;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs.Order;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class OrderService : IOrderService
{
    private readonly DetailingDatabaseContext _context;

    public OrderService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<OrderDto>> GetAllAsync()
    {
        return await _context.Orders
            .Include(o => o.Client)
            .Include(o => o.Vehicle)
            .Include(o => o.Orderworkers)
                .ThenInclude(ow => ow.User)
            .Include(o => o.Orderservices)
                .ThenInclude(os => os.Service)
            .Select(o => new OrderDto
            {
                Id = o.Id,
                ClientId = o.ClientId,
                ClientName = o.Client.Name,
                ClientPhone = o.Client.PhoneNumber,
                // Use vehicle data if vehicleId is set, otherwise fall back to client data
                CarManufacturer = o.Vehicle != null ? o.Vehicle.CarManufacturer : o.Client.CarManufacturer,
                CarModel = o.Vehicle != null ? o.Vehicle.CarModel : o.Client.CarModel,
                CarColor = o.Vehicle != null ? o.Vehicle.CarColor : o.Client.CarColor,
                VehicleRegistrationPlate = o.Vehicle != null ? o.Vehicle.VehicleRegistrationPlate : o.Client.VehicleRegistrationPlate,
                Status = o.Status,
                TotalAmount = o.TotalAmount ?? 0,
                TotalCost = o.TotalCost ?? 0,
                Profit = o.Profit ?? 0,
                PaymentType = o.PaymentType,
                AcquiringFee = o.AcquiringFee,
                OverheadAmount = o.OverheadAmount,
                OrderDate = o.OrderDate ?? DateTime.MinValue,
                Workers = o.Orderworkers.Select(ow => new OrderWorkerDto
                {
                    Id = ow.Id,
                    UserId = ow.UserId,
                    Username = ow.User.Username,
                    Name = ow.User.Name,
                    CommissionPercent = ow.CommissionPercent,
                    EarnedAmount = ow.EarnedAmount
                }).ToList(),
                Services = o.Orderservices.Select(os => new OrderServiceDetailDto
                {
                    Id = os.Id,
                    ServiceId = os.ServiceId,
                    ServiceName = os.Service.Name,
                    CustomPrice = os.CustomPrice
                }).ToList()
            })
            .ToListAsync();
    }

    public async Task<OrderDto?> GetByIdAsync(int id)
    {
        var order = await _context.Orders
            .Include(o => o.Client)
            .Include(o => o.Vehicle)
            .Include(o => o.Orderworkers)
                .ThenInclude(ow => ow.User)
            .Include(o => o.Orderservices)
                .ThenInclude(os => os.Service)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null) return null;

        return new OrderDto
        {
            Id = order.Id,
            ClientId = order.ClientId,
            ClientName = order.Client.Name,
            ClientPhone = order.Client.PhoneNumber,
            // Use vehicle data if vehicleId is set, otherwise fall back to client data
            CarManufacturer = order.Vehicle?.CarManufacturer ?? order.Client.CarManufacturer,
            CarModel = order.Vehicle?.CarModel ?? order.Client.CarModel,
            CarColor = order.Vehicle?.CarColor ?? order.Client.CarColor,
            VehicleRegistrationPlate = order.Vehicle?.VehicleRegistrationPlate ?? order.Client.VehicleRegistrationPlate,
            Status = order.Status,
            TotalAmount = order.TotalAmount ?? 0,
            TotalCost = order.TotalCost ?? 0,
            Profit = order.Profit ?? 0,
            PaymentType = order.PaymentType,
            AcquiringFee = order.AcquiringFee,
            OverheadAmount = order.OverheadAmount,
            OrderDate = order.OrderDate ?? DateTime.MinValue,
            Workers = order.Orderworkers.Select(ow => new OrderWorkerDto
            {
                Id = ow.Id,
                UserId = ow.UserId,
                Username = ow.User.Username,
                Name = ow.User.Name,
                CommissionPercent = ow.CommissionPercent,
                EarnedAmount = ow.EarnedAmount
            }).ToList(),
            Services = order.Orderservices.Select(os => new OrderServiceDetailDto
            {
                Id = os.Id,
                ServiceId = os.ServiceId,
                ServiceName = os.Service.Name,
                CustomPrice = os.CustomPrice
            }).ToList()
        };
    }

    public async Task<OrderDto> CreateAsync(CreateOrderDto dto)
    {
        var order = new Order
        {
            ClientId = dto.ClientId,
            VehicleId = dto.VehicleId,
            Status = OrderStatus.Created,
            OrderDate = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified),
        };

        _context.Orders.Add(order);
        await _context.SaveChangesAsync();

        // Add services to the order
        if (dto.Services != null && dto.Services.Any())
        {
            decimal totalAmount = 0;
            foreach (var serviceDto in dto.Services)
            {
                var service = await _context.Services.FindAsync(serviceDto.ServiceId);
                if (service != null)
                {
                    var price = serviceDto.CustomPrice ?? service.BasePrice;
                    var orderService = new Entities.OrderService
                    {
                        OrderId = order.Id,
                        ServiceId = serviceDto.ServiceId,
                        CustomPrice = price
                    };
                    _context.Set<Entities.OrderService>().Add(orderService);
                    totalAmount += price;
                }
            }
            
            // Обновляем total_amount заказа (включая амортизацию)
            order.TotalAmount = totalAmount + (dto.OverheadAmount ?? 0);
            order.OverheadAmount = dto.OverheadAmount;
            await _context.SaveChangesAsync();
        }

        // Add workers to the order if specified
        if (dto.WorkerIds != null && dto.WorkerIds.Any())
        {
            foreach (var workerId in dto.WorkerIds)
            {
                // Получаем процент комиссии работника из его профиля
                var user = await _context.Users.FindAsync(workerId);
                var orderWorker = new OrderWorker
                {
                    OrderId = order.Id,
                    UserId = workerId,
                    CommissionPercent = user?.CommissionPercent ?? 0
                };
                _context.Set<OrderWorker>().Add(orderWorker);
            }
            await _context.SaveChangesAsync();
        }

        // Reload order to get calculated values from database triggers
        await _context.Entry(order).ReloadAsync();
        await _context.Entry(order).Reference(o => o.Client).LoadAsync();
        if (order.VehicleId.HasValue)
        {
            await _context.Entry(order).Reference(o => o.Vehicle).LoadAsync();
        }

        return new OrderDto()
        {
            Id = order.Id,
            ClientId = order.ClientId,
            ClientName = order.Client.Name,
            ClientPhone = order.Client.PhoneNumber,
            // Use vehicle data if vehicleId is set, otherwise fall back to client data
            CarManufacturer = order.Vehicle?.CarManufacturer ?? order.Client.CarManufacturer,
            CarModel = order.Vehicle?.CarModel ?? order.Client.CarModel,
            CarColor = order.Vehicle?.CarColor ?? order.Client.CarColor,
            VehicleRegistrationPlate = order.Vehicle?.VehicleRegistrationPlate ?? order.Client.VehicleRegistrationPlate,
            Status = order.Status,
            TotalAmount = order.TotalAmount ?? 0,
            TotalCost = order.TotalCost ?? 0,
            Profit = order.Profit ?? 0,
            PaymentType = order.PaymentType,
            AcquiringFee = order.AcquiringFee,
            OrderDate = order.OrderDate ?? DateTime.MinValue,
        };
    }

    public async Task<bool> UpdateAsync(int id, UpdateOrderDto dto)
    {
        var order = await _context.Orders.FindAsync(id);
        if (order == null) return false;

        order.Status = dto.Status;
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var order = await _context.Orders.FindAsync(id);
        if (order == null) return false;

        _context.Orders.Remove(order);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> AddInventoryUsageAsync(int orderId, AddInventoryToOrderDto dto)
    {
        var order = await _context.Orders.FindAsync(orderId);
        if (order == null) return false;

        // Добавляем расходники к заказу
        decimal totalCost = order.TotalCost ?? 0;
        
        foreach (var usage in dto.InventoryUsages)
        {
            var inventoryItem = await _context.InventoryItems.FindAsync(usage.InventoryItemId);
            if (inventoryItem == null) continue;

            var orderInventoryUsage = new OrderInventoryUsage
            {
                OrderId = orderId,
                InventoryItemId = usage.InventoryItemId,
                QuantityUsed = usage.Quantity
            };

            _context.Set<OrderInventoryUsage>().Add(orderInventoryUsage);

            // Рассчитываем стоимость расходников
            totalCost += inventoryItem.CostPrice * usage.Quantity;

            // Уменьшаем количество в инвентаре
            inventoryItem.Quantity -= usage.Quantity;
        }

        // Обновляем total_cost и статус заказа
        order.TotalCost = totalCost;
        order.Status = OrderStatus.Done;
        order.PaymentType = dto.PaymentType;

        // Получаем процент эквайринга для выбранного типа оплаты
        var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == dto.PaymentType);
        decimal acquiringFeePercent = balance?.AcquiringFeePercent ?? 0;
        
        // Рассчитываем комиссию эквайринга от суммы заказа
        decimal acquiringFee = (order.TotalAmount ?? 0) * (acquiringFeePercent / 100);
        order.AcquiringFee = acquiringFee;

        // Рассчитываем комиссии работников на основе валовой прибыли
        // Валовая прибыль = total_amount - total_cost - acquiring_fee
        decimal grossProfit = (order.TotalAmount ?? 0) - totalCost - acquiringFee;
        
        // Загружаем работников заказа
        var orderWorkers = await _context.Set<OrderWorker>()
            .Where(ow => ow.OrderId == orderId)
            .ToListAsync();

        decimal totalCommissions = 0;
        foreach (var orderWorker in orderWorkers)
        {
            if (orderWorker.CommissionPercent.HasValue && orderWorker.CommissionPercent > 0)
            {
                // Рассчитываем заработок работника как процент от валовой прибыли
                orderWorker.EarnedAmount = grossProfit * (orderWorker.CommissionPercent.Value / 100);
                totalCommissions += orderWorker.EarnedAmount.Value;

                // Добавляем заработок к балансу работника
                var user = await _context.Users.FindAsync(orderWorker.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0) + orderWorker.EarnedAmount.Value;
                }
            }
        }

        // Чистая прибыль = валовая прибыль - комиссии работников
        order.Profit = grossProfit - totalCommissions;

        // Добавляем деньги на баланс выбранного типа оплаты (за вычетом комиссии эквайринга)
        if (balance != null)
        {
            decimal amountToAdd = (order.TotalAmount ?? 0) - acquiringFee;
            balance.Amount += amountToAdd;
            balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

            // Создаем транзакцию дохода
            var transaction = new BalanceTransaction
            {
                BalanceId = balance.Id,
                PaymentType = dto.PaymentType,
                Amount = amountToAdd,
                TransactionType = "Income",
                Description = $"Оплата заказа #{orderId}. Эквайринг: {acquiringFeePercent}% (₽{acquiringFee:F2})",
                OrderId = orderId,
                CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
            };
            _context.BalanceTransactions.Add(transaction);
        }

        // Сохраняем все изменения одной транзакцией (расходники, инвентарь, total_cost, status, profit, earned_amount, user balance, balance amount, transaction)
        await _context.SaveChangesAsync();

        return true;
    }
}
