using Detailing.Core.Data;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs.Order;
using Detailing.Core.DTOs.Notification;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class OrderService : IOrderService
{
    private readonly DetailingDatabaseContext _context;
    private readonly INotificationService _notificationService;

    public OrderService(DetailingDatabaseContext context, INotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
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
            .Include(o => o.Orderinventoryusages)
                .ThenInclude(oiu => oiu.InventoryItem)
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
                WorkerSalary = o.Orderworkers.Sum(ow => ow.EarnedAmount ?? 0),
                PaymentType = o.PaymentType,
                AcquiringFee = o.AcquiringFee,
                OverheadAmount = o.OverheadAmount,
                ManualConsumablesCost = o.ManualConsumablesCost,
                OrderDate = o.OrderDate ?? DateTime.MinValue,
                CompletedAt = o.CompletedAt,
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
                }).ToList(),
                InventoryUsages = o.Orderinventoryusages.Select(oiu => new OrderInventoryUsageDetailDto
                {
                    Id = oiu.Id,
                    InventoryItemId = oiu.InventoryItemId,
                    InventoryItemName = oiu.InventoryItem.Name,
                    QuantityUsed = oiu.QuantityUsed,
                    Unit = oiu.InventoryItem.Unit.ToString(),
                    CostPrice = oiu.InventoryItem.CostPrice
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
            .Include(o => o.Orderinventoryusages)
                .ThenInclude(oiu => oiu.InventoryItem)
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
            WorkerSalary = order.Orderworkers.Sum(ow => ow.EarnedAmount ?? 0),
            PaymentType = order.PaymentType,
            AcquiringFee = order.AcquiringFee,
            OverheadAmount = order.OverheadAmount,
            ManualConsumablesCost = order.ManualConsumablesCost,
            OrderDate = order.OrderDate ?? DateTime.MinValue,
            Workers = order.Orderworkers.Select(ow => new OrderWorkerDto
            {
                Id = ow.Id,
                UserId = ow.UserId,
                Username = ow.User.Username,
                Name = ow.User.Name,
                CommissionPercent = ow.CommissionPercent,
                EarnedAmount = ow.EarnedAmount,
                PaymentType = ow.PaymentType,
                FixedAmount = ow.FixedAmount
            }).ToList(),
            Services = order.Orderservices.Select(os => new OrderServiceDetailDto
            {
                Id = os.Id,
                ServiceId = os.ServiceId,
                ServiceName = os.Service.Name,
                CustomPrice = os.CustomPrice
            }).ToList(),
            InventoryUsages = order.Orderinventoryusages.Select(oiu => new OrderInventoryUsageDetailDto
            {
                Id = oiu.Id,
                InventoryItemId = oiu.InventoryItemId,
                InventoryItemName = oiu.InventoryItem.Name,
                QuantityUsed = oiu.QuantityUsed,
                Unit = oiu.InventoryItem.Unit.ToString(),
                CostPrice = oiu.InventoryItem.CostPrice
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
            // Загружаем клиента и автомобиль для уведомления
            var client = await _context.Clients.FindAsync(dto.ClientId);
            var vehicle = dto.VehicleId.HasValue 
                ? await _context.ClientVehicles.FindAsync(dto.VehicleId.Value) 
                : null;
            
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
                
                // Создаем уведомление для работника
                var carInfo = vehicle != null 
                    ? $"{vehicle.CarManufacturer} {vehicle.CarModel}"
                    : (client?.CarManufacturer != null && client?.CarModel != null
                        ? $"{client.CarManufacturer} {client.CarModel}"
                        : "автомобиль");
                
                var plateInfo = vehicle?.VehicleRegistrationPlate ?? client?.VehicleRegistrationPlate;
                var carDescription = plateInfo != null ? $"{carInfo} ({plateInfo})" : carInfo;
                
                await _notificationService.CreateAsync(new CreateNotificationDto
                {
                    UserId = workerId,
                    OrderId = order.Id,
                    Title = "Новое назначение на заказ",
                    Message = $"Вы назначены на работу с {carDescription}. Клиент: {client?.Name ?? "Неизвестен"}. Заказ #{order.Id}"
                });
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
            CompletedAt = order.CompletedAt,
        };
    }

    public async Task<bool> UpdateAsync(int id, UpdateOrderDto dto)
    {
        var order = await _context.Orders.FindAsync(id);
        if (order == null) return false;

        var oldStatus = order.Status;
        order.Status = dto.Status;
        
        // Проставляем дату выполнения при переходе в статус Done
        if (dto.Status == OrderStatus.Done && oldStatus != OrderStatus.Done)
        {
            order.CompletedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
        }
        
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> UpdateWorkersAsync(int orderId, UpdateOrderWorkersDto dto)
    {
        var order = await _context.Orders.FindAsync(orderId);
        if (order == null) return false;

        // Проверяем, был ли заказ завершен (баланс начисляется только для завершенных заказов)
        bool isOrderCompleted = order.Status == OrderStatus.Done;

        // Удаляем существующих работников и возвращаем их заработок (только если заказ завершен)
        var existingWorkers = await _context.Set<OrderWorker>()
            .Where(ow => ow.OrderId == orderId)
            .ToListAsync();
        
        // Возвращаем заработок работникам обратно (только если заказ завершен)
        if (isOrderCompleted)
        {
            foreach (var existingWorker in existingWorkers)
            {
                if (existingWorker.EarnedAmount.HasValue && existingWorker.EarnedAmount > 0)
                {
                    var user = await _context.Users.FindAsync(existingWorker.UserId);
                    if (user != null)
                    {
                        user.Balance = (user.Balance ?? 0) - existingWorker.EarnedAmount.Value;
                    }
                }
            }
        }
        
        _context.Set<OrderWorker>().RemoveRange(existingWorkers);

        // Добавляем новых работников с указанными процентами
        decimal totalCommissions = 0;
        decimal acquiringFee = order.AcquiringFee ?? 0;
        decimal totalCost = order.TotalCost ?? 0;
        decimal grossProfit = (order.TotalAmount ?? 0) - totalCost - acquiringFee;
        
        foreach (var workerDto in dto.Workers)
        {
            var orderWorker = new OrderWorker
            {
                OrderId = orderId,
                UserId = workerDto.UserId,
                CommissionPercent = workerDto.CommissionPercent,
                PaymentType = workerDto.PaymentType ?? "Percent",
                FixedAmount = workerDto.FixedAmount
            };
            
            // Рассчитываем заработок работника в зависимости от типа оплаты
            var paymentType = workerDto.PaymentType ?? "Percent";
            
            if (paymentType == "Fixed" && workerDto.FixedAmount.HasValue && workerDto.FixedAmount > 0)
            {
                // Фиксированная сумма
                orderWorker.EarnedAmount = workerDto.FixedAmount.Value;
                totalCommissions += orderWorker.EarnedAmount.Value;
            }
            else if (workerDto.CommissionPercent.HasValue && workerDto.CommissionPercent > 0)
            {
                // Процент от валовой прибыли
                orderWorker.EarnedAmount = grossProfit * (workerDto.CommissionPercent.Value / 100);
                totalCommissions += orderWorker.EarnedAmount.Value;
            }
            
            // Добавляем заработок к балансу работника (только если заказ завершен)
            if (isOrderCompleted && orderWorker.EarnedAmount.HasValue && orderWorker.EarnedAmount > 0)
            {
                var user = await _context.Users.FindAsync(workerDto.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0) + orderWorker.EarnedAmount.Value;
                }
            }
            
            _context.Set<OrderWorker>().Add(orderWorker);
        }

        // Пересчитываем прибыль
        order.Profit = grossProfit - totalCommissions;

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

        // Запоминаем старый статус для проверки, был ли заказ уже оплачен
        var wasAlreadyDone = order.Status == OrderStatus.Done;

        // Получаем текущую стоимость расходников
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

        // Добавляем ручную корректировку стоимости расходников
        if (dto.ManualConsumablesCost.HasValue)
        {
            order.ManualConsumablesCost = dto.ManualConsumablesCost.Value;
            totalCost += dto.ManualConsumablesCost.Value;
        }

        // Обновляем total_cost и статус заказа
        order.TotalCost = totalCost;
        
        // Изменяем статус только если указано в параметре (по умолчанию true)
        if (dto.ChangeStatusToDone ?? true)
        {
            order.Status = OrderStatus.Done;
            order.CompletedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
        }
        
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
            // Сохраняем старую зарплату для корректировки баланса
            var oldEarnedAmount = orderWorker.EarnedAmount ?? 0;
            
            // Определяем тип оплаты (по умолчанию процент)
            var paymentType = orderWorker.PaymentType ?? "Percent";
            
            if (paymentType == "Fixed" && orderWorker.FixedAmount.HasValue && orderWorker.FixedAmount > 0)
            {
                // Фиксированная сумма
                orderWorker.EarnedAmount = orderWorker.FixedAmount.Value;
                totalCommissions += orderWorker.EarnedAmount.Value;
            }
            else if (orderWorker.CommissionPercent.HasValue && orderWorker.CommissionPercent > 0)
            {
                // Процент от валовой прибыли
                orderWorker.EarnedAmount = grossProfit * (orderWorker.CommissionPercent.Value / 100);
                totalCommissions += orderWorker.EarnedAmount.Value;
            }

            // Обновляем баланс работника ТОЛЬКО если заказ завершается впервые
            // Если заказ уже был завершен или не завершается сейчас, баланс не трогаем
            // (баланс будет обновлен через UpdateWorkersAsync при изменении работников)
            if (!wasAlreadyDone && (dto.ChangeStatusToDone ?? true) && orderWorker.EarnedAmount.HasValue && orderWorker.EarnedAmount > 0)
            {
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
        // ТОЛЬКО если заказ переходит в статус Done впервые (не был оплачен ранее)
        if (balance != null && !wasAlreadyDone && (dto.ChangeStatusToDone ?? true))
        {
            decimal amountToAdd = (order.TotalAmount ?? 0) - acquiringFee;
            balance.Amount += amountToAdd;
            balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

            // Создаем транзакцию дохода
            var incomeTransaction = new BalanceTransaction
            {
                BalanceId = balance.Id,
                PaymentType = dto.PaymentType,
                Amount = amountToAdd,
                TransactionType = "Income",
                Description = $"Оплата заказа #{orderId}. Эквайринг: {acquiringFeePercent}% (₽{acquiringFee:F2})",
                OrderId = orderId,
                CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
            };
            _context.BalanceTransactions.Add(incomeTransaction);

            // Создаем транзакцию расхода на расходники (если есть расходы)
            if (totalCost > 0)
            {
                var expenseTransaction = new BalanceTransaction
                {
                    BalanceId = balance.Id,
                    PaymentType = dto.PaymentType,
                    Amount = -totalCost, // Отрицательное значение для расхода
                    TransactionType = "Expense",
                    Description = $"Расходники для заказа #{orderId}" + 
                                  (dto.ManualConsumablesCost.HasValue ? $" (вкл. доп. ₽{dto.ManualConsumablesCost.Value:F2})" : ""),
                    OrderId = orderId,
                    CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                };
                _context.BalanceTransactions.Add(expenseTransaction);
            }
        }

        // Сохраняем все изменения одной транзакцией (расходники, инвентарь, total_cost, status, profit, earned_amount, user balance, balance amount, transaction)
        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> AddServicesToOrderAsync(int orderId, AddServicesToOrderDto dto)
    {
        var order = await _context.Orders
            .Include(o => o.Orderworkers)
            .FirstOrDefaultAsync(o => o.Id == orderId);
        
        if (order == null) return false;

        // Добавляем новые услуги
        decimal additionalAmount = 0;
        foreach (var serviceDto in dto.Services)
        {
            var service = await _context.Services.FindAsync(serviceDto.ServiceId);
            if (service != null)
            {
                var price = serviceDto.CustomPrice ?? service.BasePrice;
                var orderService = new Entities.OrderService
                {
                    OrderId = orderId,
                    ServiceId = serviceDto.ServiceId,
                    CustomPrice = price
                };
                _context.Set<Entities.OrderService>().Add(orderService);
                additionalAmount += price;
            }
        }

        // Обновляем total_amount заказа
        order.TotalAmount = (order.TotalAmount ?? 0) + additionalAmount;

        // Пересчитываем все финансовые показатели
        decimal totalCost = order.TotalCost ?? 0;
        decimal acquiringFee = order.AcquiringFee ?? 0;
        
        // Если есть тип оплаты, пересчитываем комиссию эквайринга
        if (!string.IsNullOrEmpty(order.PaymentType))
        {
            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == order.PaymentType);
            decimal acquiringFeePercent = balance?.AcquiringFeePercent ?? 0;
            acquiringFee = (order.TotalAmount ?? 0) * (acquiringFeePercent / 100);
            order.AcquiringFee = acquiringFee;
        }

        // Валовая прибыль = total_amount - total_cost - acquiring_fee
        decimal grossProfit = (order.TotalAmount ?? 0) - totalCost - acquiringFee;

        // Пересчитываем зарплаты работников
        var orderWorkers = await _context.Set<OrderWorker>()
            .Where(ow => ow.OrderId == orderId)
            .ToListAsync();

        decimal totalCommissions = 0;
        foreach (var orderWorker in orderWorkers)
        {
            // Возвращаем старую зарплату
            if (orderWorker.EarnedAmount.HasValue && orderWorker.EarnedAmount > 0)
            {
                var user = await _context.Users.FindAsync(orderWorker.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0) - orderWorker.EarnedAmount.Value;
                }
            }

            // Рассчитываем новую зарплату
            if (orderWorker.CommissionPercent.HasValue && orderWorker.CommissionPercent > 0)
            {
                orderWorker.EarnedAmount = grossProfit * (orderWorker.CommissionPercent.Value / 100);
                totalCommissions += orderWorker.EarnedAmount.Value;

                // Добавляем новую зарплату к балансу работника
                var user = await _context.Users.FindAsync(orderWorker.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0) + orderWorker.EarnedAmount.Value;
                }
            }
        }

        // Чистая прибыль = валовая прибыль - комиссии работников
        order.Profit = grossProfit - totalCommissions;

        // Если заказ уже был оплачен, обновляем баланс
        if (!string.IsNullOrEmpty(order.PaymentType) && order.Status == OrderStatus.Done)
        {
            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == order.PaymentType);
            if (balance != null)
            {
                // Добавляем разницу (новая сумма минус комиссия эквайринга)
                decimal amountToAdd = additionalAmount - (additionalAmount * (balance.AcquiringFeePercent / 100));
                balance.Amount += amountToAdd;
                balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

                // Создаем транзакцию дохода
                var transaction = new BalanceTransaction
                {
                    BalanceId = balance.Id,
                    PaymentType = order.PaymentType,
                    Amount = amountToAdd,
                    TransactionType = "Income",
                    Description = $"Добавление услуг к заказу #{orderId}",
                    OrderId = orderId,
                    CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                };
                _context.BalanceTransactions.Add(transaction);
            }
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RemoveServiceFromOrderAsync(int orderId, int orderServiceId)
    {
        var order = await _context.Orders
            .Include(o => o.Orderservices)
            .Include(o => o.Orderworkers)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        if (order == null)
            return false;

        var orderService = order.Orderservices.FirstOrDefault(os => os.Id == orderServiceId);
        if (orderService == null)
            return false;

        // Сохраняем цену удаляемой услуги
        decimal servicePrice = orderService.CustomPrice;

        // Удаляем услугу
        _context.Set<Entities.OrderService>().Remove(orderService);

        // Обновляем общую сумму заказа
        order.TotalAmount = (order.TotalAmount ?? 0) - servicePrice;

        // Пересчитываем комиссию эквайринга
        decimal acquiringFee = 0;
        if (!string.IsNullOrEmpty(order.PaymentType))
        {
            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == order.PaymentType);
            if (balance != null)
            {
                acquiringFee = (order.TotalAmount ?? 0) * (balance.AcquiringFeePercent / 100);
            }
        }
        order.AcquiringFee = acquiringFee;

        // Пересчитываем прибыль
        decimal totalCost = order.TotalCost ?? 0;
        decimal overheadAmount = order.OverheadAmount ?? 0;
        decimal grossProfit = (order.TotalAmount ?? 0) - totalCost - acquiringFee - overheadAmount;

        // Пересчитываем зарплаты работников
        decimal totalCommissions = 0;
        foreach (var orderWorker in order.Orderworkers)
        {
            // Возвращаем старую зарплату
            if (orderWorker.EarnedAmount.HasValue && orderWorker.EarnedAmount > 0)
            {
                var user = await _context.Users.FindAsync(orderWorker.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0) - orderWorker.EarnedAmount.Value;
                }
            }

            // Рассчитываем новую зарплату
            if (orderWorker.CommissionPercent.HasValue && orderWorker.CommissionPercent > 0)
            {
                orderWorker.EarnedAmount = grossProfit * (orderWorker.CommissionPercent.Value / 100);
                totalCommissions += orderWorker.EarnedAmount.Value;

                // Добавляем новую зарплату к балансу работника
                var user = await _context.Users.FindAsync(orderWorker.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0) + orderWorker.EarnedAmount.Value;
                }
            }
        }

        // Чистая прибыль = валовая прибыль - комиссии работников
        order.Profit = grossProfit - totalCommissions;

        // Если заказ был оплачен, обновляем баланс
        if (!string.IsNullOrEmpty(order.PaymentType) && order.Status == OrderStatus.Done)
        {
            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == order.PaymentType);
            if (balance != null)
            {
                // Вычитаем сумму услуги с учетом комиссии эквайринга
                decimal amountToSubtract = servicePrice - (servicePrice * (balance.AcquiringFeePercent / 100));
                balance.Amount -= amountToSubtract;
                balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

                // Создаем транзакцию расхода
                var transaction = new BalanceTransaction
                {
                    BalanceId = balance.Id,
                    PaymentType = order.PaymentType,
                    Amount = -amountToSubtract,
                    TransactionType = "Expense",
                    Description = $"Удаление услуги из заказа #{orderId}",
                    OrderId = orderId,
                    CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                };
                _context.BalanceTransactions.Add(transaction);
            }
        }

        await _context.SaveChangesAsync();
        return true;
    }
}
