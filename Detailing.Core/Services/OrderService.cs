using Detailing.Core.Data;
using Detailing.Core.DTOs.Notification;
using Detailing.Core.DTOs.Order;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Detailing.Core.Interfaces;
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
        var orders = await LoadFullOrdersQuery()
            .OrderByDescending(o => o.OrderDate)
            .ToListAsync();

        return orders.Select(MapToDto).ToList();
    }

    public async Task<OrderDto?> GetByIdAsync(int id)
    {
        var order = await LoadFullOrdersQuery()
            .FirstOrDefaultAsync(o => o.Id == id);

        return order == null ? null : MapToDto(order);
    }

    public async Task<OrderDto> CreateAsync(CreateOrderDto dto)
    {
        var settings = await GetOrCreateSettingsAsync();
        var partners = await _context.Partners.OrderBy(p => p.SortOrder).ToListAsync();
        var now = TransactionHelper.UtcNowUnspecified();

        var order = new Order
        {
            ClientId = dto.ClientId,
            VehicleId = dto.VehicleId,
            Status = OrderStatus.Created,
            OrderDate = now,
            OverheadAmount = dto.OverheadAmount
        };

        _context.Orders.Add(order);
        await _context.SaveChangesAsync();

        var notifiedWorkerIds = new HashSet<int>();

        if (dto.Services != null && dto.Services.Count > 0)
        {
            foreach (var serviceDto in dto.Services)
            {
                var service = await _context.Services.FindAsync(serviceDto.ServiceId);
                if (service == null) continue;

                var orderService = BuildOrderServiceEntity(order.Id, service, serviceDto, settings, partners);
                _context.Orderservices.Add(orderService);
                await _context.SaveChangesAsync();

                if (serviceDto.Workers != null && serviceDto.Workers.Count > 0)
                {
                    foreach (var workerDto in serviceDto.Workers)
                    {
                        var user = await _context.Users.FindAsync(workerDto.UserId);
                        var orderWorker = new OrderWorker
                        {
                            OrderId = order.Id,
                            OrderServiceId = orderService.Id,
                            UserId = workerDto.UserId,
                            PaymentType = workerDto.PaymentType ?? "Percent",
                            CommissionPercent = workerDto.CommissionPercent ?? user?.CommissionPercent ?? 0m,
                            FixedAmount = workerDto.FixedAmount
                        };
                        _context.Orderworkers.Add(orderWorker);
                        notifiedWorkerIds.Add(workerDto.UserId);
                    }
                }
            }
            await _context.SaveChangesAsync();
        }

        // Обратная совместимость: если работники переданы общим списком без привязки к услугам
        if (dto.WorkerIds != null && dto.WorkerIds.Count > 0 && notifiedWorkerIds.Count == 0)
        {
            foreach (var workerId in dto.WorkerIds)
            {
                var user = await _context.Users.FindAsync(workerId);
                var orderWorker = new OrderWorker
                {
                    OrderId = order.Id,
                    UserId = workerId,
                    PaymentType = "Percent",
                    CommissionPercent = user?.CommissionPercent ?? 0m
                };
                _context.Orderworkers.Add(orderWorker);
                notifiedWorkerIds.Add(workerId);
            }
            await _context.SaveChangesAsync();
        }

        // Пересчитываем предварительные финансовые показатели заказа (без эквайринга, т.к. заказ ещё не оплачен)
        var loadedOrder = await LoadFullOrdersQuery().FirstAsync(o => o.Id == order.Id);
        OrderFinancialCalculator.RecalculateOrder(loadedOrder, 0m);
        await _context.SaveChangesAsync();

        // Уведомления назначенным работникам
        await NotifyWorkersAsync(loadedOrder, notifiedWorkerIds);

        return MapToDto(loadedOrder);
    }

    public async Task<bool> UpdateAsync(int id, UpdateOrderDto dto)
    {
        var order = await _context.Orders.FindAsync(id);
        if (order == null) return false;

        var oldStatus = order.Status;
        order.Status = dto.Status;

        if (dto.Status == OrderStatus.Done && oldStatus != OrderStatus.Done)
        {
            order.CompletedAt = TransactionHelper.UtcNowUnspecified();
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateDetailsAsync(int orderId, UpdateOrderDetailsDto dto)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var order = await LoadFullOrdersQuery().FirstOrDefaultAsync(o => o.Id == orderId);
            if (order == null) return false;

            bool isCompleted = order.Status == OrderStatus.Done;
            if (isCompleted)
            {
                await ReverseOrderSettlementsAsync(order);
            }

            if (dto.OverheadAmount.HasValue)
                order.OverheadAmount = dto.OverheadAmount.Value;

            if (!string.IsNullOrWhiteSpace(dto.PaymentType))
                order.PaymentType = dto.PaymentType;

            var settings = await GetOrCreateSettingsAsync();
            var partners = await _context.Partners.OrderBy(p => p.SortOrder).ToListAsync();

            // Удаляем старые услуги и работников заказа, создаём актуальный состав
            var existingWorkers = await _context.Orderworkers.Where(w => w.OrderId == orderId).ToListAsync();
            _context.Orderworkers.RemoveRange(existingWorkers);

            var existingServices = await _context.Orderservices.Where(s => s.OrderId == orderId).ToListAsync();
            _context.Orderservices.RemoveRange(existingServices);
            await _context.SaveChangesAsync();

            foreach (var serviceDto in dto.Services)
            {
                var service = await _context.Services.FindAsync(serviceDto.ServiceId);
                if (service == null) continue;

                var orderService = BuildOrderServiceEntity(order.Id, service, serviceDto, settings, partners);
                _context.Orderservices.Add(orderService);
                await _context.SaveChangesAsync();

                if (serviceDto.Workers != null && serviceDto.Workers.Count > 0)
                {
                    foreach (var workerDto in serviceDto.Workers)
                    {
                        var user = await _context.Users.FindAsync(workerDto.UserId);
                        _context.Orderworkers.Add(new OrderWorker
                        {
                            OrderId = order.Id,
                            OrderServiceId = orderService.Id,
                            UserId = workerDto.UserId,
                            PaymentType = workerDto.PaymentType ?? "Percent",
                            CommissionPercent = workerDto.CommissionPercent ?? user?.CommissionPercent ?? 0m,
                            FixedAmount = workerDto.FixedAmount
                        });
                    }
                    await _context.SaveChangesAsync();
                }
            }

            var reloaded = await LoadFullOrdersQuery().FirstAsync(o => o.Id == orderId);
            decimal acquiringPercent = 0m;
            Balance? balance = null;
            if (!string.IsNullOrEmpty(reloaded.PaymentType))
            {
                balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == reloaded.PaymentType);
                acquiringPercent = balance?.AcquiringFeePercent ?? 0m;
            }

            OrderFinancialCalculator.RecalculateOrder(reloaded, acquiringPercent);

            if (isCompleted)
            {
                await ApplyOrderSettlementsAsync(reloaded, balance, acquiringPercent);
            }

            await _context.SaveChangesAsync();
            return true;
        });
    }

    public async Task<bool> UpdateWorkersAsync(int orderId, UpdateOrderWorkersDto dto)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var order = await LoadFullOrdersQuery().FirstOrDefaultAsync(o => o.Id == orderId);
            if (order == null) return false;

            bool isOrderCompleted = order.Status == OrderStatus.Done;
            if (isOrderCompleted)
            {
                await ReverseOrderSettlementsAsync(order);
            }

            var existingWorkers = await _context.Orderworkers
                .Where(ow => ow.OrderId == orderId)
                .ToListAsync();
            _context.Orderworkers.RemoveRange(existingWorkers);
            await _context.SaveChangesAsync();

            foreach (var workerDto in dto.Workers)
            {
                _context.Orderworkers.Add(new OrderWorker
                {
                    OrderId = orderId,
                    UserId = workerDto.UserId,
                    CommissionPercent = workerDto.CommissionPercent,
                    PaymentType = workerDto.PaymentType ?? "Percent",
                    FixedAmount = workerDto.FixedAmount
                });
            }
            await _context.SaveChangesAsync();

            var reloaded = await LoadFullOrdersQuery().FirstAsync(o => o.Id == orderId);
            Balance? balance = null;
            decimal acquiringPercent = 0m;
            if (!string.IsNullOrEmpty(reloaded.PaymentType))
            {
                balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == reloaded.PaymentType);
                acquiringPercent = balance?.AcquiringFeePercent ?? 0m;
            }

            OrderFinancialCalculator.RecalculateOrder(reloaded, acquiringPercent);

            if (isOrderCompleted)
            {
                await ApplyOrderSettlementsAsync(reloaded, balance, acquiringPercent);
            }

            await _context.SaveChangesAsync();
            return true;
        });
    }

    public async Task<bool> DeleteAsync(int id)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var order = await LoadFullOrdersQuery().FirstOrDefaultAsync(o => o.Id == id);
            if (order == null) return false;

            if (order.Status == OrderStatus.Done)
            {
                await ReverseOrderSettlementsAsync(order);
            }

            _context.Orders.Remove(order);
            await _context.SaveChangesAsync();
            return true;
        });
    }

    public async Task<bool> AddInventoryUsageAsync(int orderId, AddInventoryToOrderDto dto)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var order = await LoadFullOrdersQuery().FirstOrDefaultAsync(o => o.Id == orderId);
            if (order == null) return false;

            bool wasAlreadyDone = order.Status == OrderStatus.Done;
            bool shouldComplete = dto.ChangeStatusToDone ?? true;

            if (wasAlreadyDone)
            {
                await ReverseOrderSettlementsAsync(order);
            }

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

                _context.Orderinventoryusages.Add(orderInventoryUsage);
                inventoryItem.Quantity -= usage.Quantity;
            }

            if (dto.ManualConsumablesCost.HasValue)
            {
                order.ManualConsumablesCost = (order.ManualConsumablesCost ?? 0m) + dto.ManualConsumablesCost.Value;
            }

            if (shouldComplete)
            {
                order.Status = OrderStatus.Done;
                order.CompletedAt ??= TransactionHelper.UtcNowUnspecified();
            }

            if (!string.IsNullOrWhiteSpace(dto.PaymentType))
            {
                order.PaymentType = dto.PaymentType;
            }

            await _context.SaveChangesAsync();

            var reloaded = await LoadFullOrdersQuery().FirstAsync(o => o.Id == orderId);
            Balance? balance = null;
            decimal acquiringPercent = 0m;
            if (!string.IsNullOrEmpty(reloaded.PaymentType))
            {
                balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == reloaded.PaymentType);
                acquiringPercent = balance?.AcquiringFeePercent ?? 0m;
            }

            OrderFinancialCalculator.RecalculateOrder(reloaded, acquiringPercent);

            if (shouldComplete || wasAlreadyDone)
            {
                await ApplyOrderSettlementsAsync(reloaded, balance, acquiringPercent);
            }

            await _context.SaveChangesAsync();
            return true;
        });
    }

    public async Task<bool> AddServicesToOrderAsync(int orderId, AddServicesToOrderDto dto)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var order = await LoadFullOrdersQuery().FirstOrDefaultAsync(o => o.Id == orderId);
            if (order == null) return false;

            bool isCompleted = order.Status == OrderStatus.Done;
            if (isCompleted)
            {
                await ReverseOrderSettlementsAsync(order);
            }

            var settings = await GetOrCreateSettingsAsync();
            var partners = await _context.Partners.OrderBy(p => p.SortOrder).ToListAsync();

            foreach (var serviceDto in dto.Services)
            {
                var service = await _context.Services.FindAsync(serviceDto.ServiceId);
                if (service == null) continue;

                var orderService = BuildOrderServiceEntity(orderId, service, serviceDto, settings, partners);
                _context.Orderservices.Add(orderService);
                await _context.SaveChangesAsync();

                if (serviceDto.Workers != null && serviceDto.Workers.Count > 0)
                {
                    foreach (var workerDto in serviceDto.Workers)
                    {
                        var user = await _context.Users.FindAsync(workerDto.UserId);
                        _context.Orderworkers.Add(new OrderWorker
                        {
                            OrderId = orderId,
                            OrderServiceId = orderService.Id,
                            UserId = workerDto.UserId,
                            PaymentType = workerDto.PaymentType ?? "Percent",
                            CommissionPercent = workerDto.CommissionPercent ?? user?.CommissionPercent ?? 0m,
                            FixedAmount = workerDto.FixedAmount
                        });
                    }
                    await _context.SaveChangesAsync();
                }
            }

            var reloaded = await LoadFullOrdersQuery().FirstAsync(o => o.Id == orderId);
            Balance? balance = null;
            decimal acquiringPercent = 0m;
            if (!string.IsNullOrEmpty(reloaded.PaymentType))
            {
                balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == reloaded.PaymentType);
                acquiringPercent = balance?.AcquiringFeePercent ?? 0m;
            }

            OrderFinancialCalculator.RecalculateOrder(reloaded, acquiringPercent);

            if (isCompleted)
            {
                await ApplyOrderSettlementsAsync(reloaded, balance, acquiringPercent);
            }

            await _context.SaveChangesAsync();
            return true;
        });
    }

    public async Task<bool> RemoveServiceFromOrderAsync(int orderId, int orderServiceId)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var order = await LoadFullOrdersQuery().FirstOrDefaultAsync(o => o.Id == orderId);
            if (order == null) return false;

            var orderService = order.Orderservices.FirstOrDefault(os => os.Id == orderServiceId);
            if (orderService == null) return false;

            bool isCompleted = order.Status == OrderStatus.Done;
            if (isCompleted)
            {
                await ReverseOrderSettlementsAsync(order);
            }

            var attachedWorkers = order.Orderworkers.Where(w => w.OrderServiceId == orderServiceId).ToList();
            _context.Orderworkers.RemoveRange(attachedWorkers);
            _context.Orderservices.Remove(orderService);
            await _context.SaveChangesAsync();

            var reloaded = await LoadFullOrdersQuery().FirstAsync(o => o.Id == orderId);
            Balance? balance = null;
            decimal acquiringPercent = 0m;
            if (!string.IsNullOrEmpty(reloaded.PaymentType))
            {
                balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == reloaded.PaymentType);
                acquiringPercent = balance?.AcquiringFeePercent ?? 0m;
            }

            OrderFinancialCalculator.RecalculateOrder(reloaded, acquiringPercent);

            if (isCompleted)
            {
                await ApplyOrderSettlementsAsync(reloaded, balance, acquiringPercent);
            }

            await _context.SaveChangesAsync();
            return true;
        });
    }

    private IQueryable<Order> LoadFullOrdersQuery()
    {
        return _context.Orders
            .Include(o => o.Client)
            .Include(o => o.Vehicle)
            .Include(o => o.Orderworkers)
                .ThenInclude(ow => ow.User)
            .Include(o => o.Orderservices)
                .ThenInclude(os => os.Service)
            .Include(o => o.Orderservices)
                .ThenInclude(os => os.OrderWorkers)
                    .ThenInclude(ow => ow.User)
            .Include(o => o.Orderinventoryusages)
                .ThenInclude(oiu => oiu.InventoryItem);
    }

    private async Task<SystemSettings> GetOrCreateSettingsAsync()
    {
        var settings = await _context.SystemSettings.FirstOrDefaultAsync();
        if (settings != null) return settings;

        settings = new SystemSettings
        {
            DefaultConsumablesPercent = 20m,
            DefaultWorkerPercent = 35m,
            DefaultReservePercent = 10m,
            IsPartnersConfigured = false,
            UpdatedAt = TransactionHelper.UtcNowUnspecified()
        };
        _context.SystemSettings.Add(settings);
        await _context.SaveChangesAsync();
        return settings;
    }

    private static Entities.OrderService BuildOrderServiceEntity(
        int orderId,
        Service service,
        OrderServiceDto dto,
        SystemSettings settings,
        List<Partner> partners)
    {
        decimal price = dto.CustomPrice ?? service.BasePrice;
        decimal consumablesPct = dto.ConsumablesPercent ?? service.DefaultConsumablesPercent ?? settings.DefaultConsumablesPercent;
        decimal consumablesCost = dto.IsManualConsumables && dto.ConsumablesCost.HasValue
            ? dto.ConsumablesCost.Value
            : Math.Round(price * (consumablesPct / 100m), 2);

        if (dto.IsManualConsumables && price > 0)
        {
            consumablesPct = Math.Round(consumablesCost / price * 100m, 2);
        }

        decimal totalWorkerPercent = dto.TotalWorkerPercent ?? service.DefaultWorkerPercent ?? settings.DefaultWorkerPercent;
        string splitMode = string.IsNullOrWhiteSpace(dto.WorkerSplitMode) ? "Equal" : dto.WorkerSplitMode;

        decimal p1Default = partners.FirstOrDefault(p => p.SortOrder == 1)?.DefaultSharePercent ?? 30m;
        decimal p2Default = partners.FirstOrDefault(p => p.SortOrder == 2)?.DefaultSharePercent ?? 30m;
        decimal p3Default = partners.FirstOrDefault(p => p.SortOrder == 3)?.DefaultSharePercent ?? 30m;
        decimal reserveDefault = settings.DefaultReservePercent;

        if (service.PartnerSplitMode == "Custom" &&
            service.P1Percent.HasValue && service.P2Percent.HasValue &&
            service.P3Percent.HasValue && service.ReservePercent.HasValue)
        {
            p1Default = service.P1Percent.Value;
            p2Default = service.P2Percent.Value;
            p3Default = service.P3Percent.Value;
            reserveDefault = service.ReservePercent.Value;
        }

        decimal p1 = dto.P1Percent ?? p1Default;
        decimal p2 = dto.P2Percent ?? p2Default;
        decimal p3 = dto.P3Percent ?? p3Default;
        decimal reserve = dto.ReservePercent ?? reserveDefault;

        OrderFinancialCalculator.ValidatePartnerSplit(p1, p2, p3, reserve);

        return new Entities.OrderService
        {
            OrderId = orderId,
            ServiceId = service.Id,
            CustomPrice = price,
            ConsumablesPercent = consumablesPct,
            ConsumablesCost = consumablesCost,
            IsManualConsumables = dto.IsManualConsumables,
            TotalWorkerPercent = totalWorkerPercent,
            WorkerSplitMode = splitMode,
            P1Percent = p1,
            P2Percent = p2,
            P3Percent = p3,
            ReservePercent = reserve
        };
    }

    private async Task ApplyOrderSettlementsAsync(Order order, Balance? balance, decimal acquiringFeePercent)
    {
        var now = TransactionHelper.UtcNowUnspecified();

        // 1. Зачисление оплаты на реальный счёт (за вычетом эквайринга)
        if (balance != null)
        {
            decimal acquiringFee = order.AcquiringFee ?? 0m;
            decimal amountToAdd = (order.TotalAmount ?? 0m) - acquiringFee;
            balance.Amount += amountToAdd;
            balance.UpdatedAt = now;

            _context.BalanceTransactions.Add(new BalanceTransaction
            {
                BalanceId = balance.Id,
                PaymentType = balance.PaymentType,
                Amount = amountToAdd,
                TransactionType = "Income",
                Description = $"Оплата заказа #{order.Id}. Эквайринг: {acquiringFeePercent}% (₽{acquiringFee:F2})",
                OrderId = order.Id,
                CreatedAt = now
            });
        }

        // 2. Зачисление зарплат мастерам
        foreach (var ow in order.Orderworkers)
        {
            if (ow.EarnedAmount.HasValue && ow.EarnedAmount.Value > 0)
            {
                var user = await _context.Users.FindAsync(ow.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0m) + ow.EarnedAmount.Value;
                }
            }
        }

        // 3. Распределение долей прибыли по 3 партнёрам
        var partners = await _context.Partners.OrderBy(p => p.SortOrder).ToListAsync();
        var p1 = partners.FirstOrDefault(p => p.SortOrder == 1);
        var p2 = partners.FirstOrDefault(p => p.SortOrder == 2);
        var p3 = partners.FirstOrDefault(p => p.SortOrder == 3);

        decimal reserveTotal = 0m;
        decimal consumablesTotal = 0m;

        foreach (var os in order.Orderservices)
        {
            reserveTotal += os.ReserveAmount;
            consumablesTotal += os.ConsumablesCost;

            CreditPartner(p1, os.P1Amount, order.Id, os.Id, os.Service?.Name, now);
            CreditPartner(p2, os.P2Amount, order.Id, os.Id, os.Service?.Name, now);
            CreditPartner(p3, os.P3Amount, order.Id, os.Id, os.Service?.Name, now);
        }

        // 4. Зачисление в фонд «Кубышка» (10%)
        if (reserveTotal > 0)
        {
            var reserveFund = await _context.FundAccounts.FirstOrDefaultAsync(f => f.Code == "Reserve");
            if (reserveFund != null)
            {
                reserveFund.Balance += reserveTotal;
                reserveFund.UpdatedAt = now;

                _context.FundTransactions.Add(new FundTransaction
                {
                    FundId = reserveFund.Id,
                    Amount = reserveTotal,
                    TransactionType = "Income",
                    Category = "Reserve",
                    PaymentType = order.PaymentType,
                    OrderId = order.Id,
                    Description = $"Отчисление в кубышку по заказу #{order.Id}",
                    CreatedAt = now
                });
            }
        }

        // 5. Зачисление удержанных расходников в «Фонд расходников и аренды»
        if (consumablesTotal > 0)
        {
            var consumablesFund = await _context.FundAccounts.FirstOrDefaultAsync(f => f.Code == "ConsumablesAndRent");
            if (consumablesFund != null)
            {
                consumablesFund.Balance += consumablesTotal;
                consumablesFund.UpdatedAt = now;

                _context.FundTransactions.Add(new FundTransaction
                {
                    FundId = consumablesFund.Id,
                    Amount = consumablesTotal,
                    TransactionType = "Income",
                    Category = "Consumables",
                    PaymentType = order.PaymentType,
                    OrderId = order.Id,
                    Description = $"Расходники по заказу #{order.Id}",
                    CreatedAt = now
                });
            }
        }
    }

    private void CreditPartner(Partner? partner, decimal amount, int orderId, int orderServiceId, string? serviceName, DateTime now)
    {
        if (partner == null || amount == 0m) return;

        partner.Balance += amount;
        _context.PartnerTransactions.Add(new PartnerTransaction
        {
            PartnerId = partner.Id,
            OrderId = orderId,
            OrderServiceId = orderServiceId,
            Amount = amount,
            TransactionType = "ProfitShare",
            Description = $"Доля по заказу #{orderId}" + (!string.IsNullOrWhiteSpace(serviceName) ? $" ({serviceName})" : ""),
            CreatedAt = now
        });
    }

    private async Task ReverseOrderSettlementsAsync(Order order)
    {
        var now = TransactionHelper.UtcNowUnspecified();

        // 1. Откат начислений мастерам
        foreach (var ow in order.Orderworkers)
        {
            if (ow.EarnedAmount.HasValue && ow.EarnedAmount.Value > 0)
            {
                var user = await _context.Users.FindAsync(ow.UserId);
                if (user != null)
                {
                    user.Balance = (user.Balance ?? 0m) - ow.EarnedAmount.Value;
                }
            }
        }

        // 2. Откат долей партнёров
        var partnerTxs = await _context.PartnerTransactions
            .Where(t => t.OrderId == order.Id && t.TransactionType == "ProfitShare")
            .ToListAsync();

        foreach (var pt in partnerTxs)
        {
            var partner = await _context.Partners.FindAsync(pt.PartnerId);
            if (partner != null)
            {
                partner.Balance -= pt.Amount;
            }
        }
        _context.PartnerTransactions.RemoveRange(partnerTxs);

        // 3. Откат поступлений в фонды
        var fundTxs = await _context.FundTransactions
            .Where(t => t.OrderId == order.Id && t.TransactionType == "Income")
            .ToListAsync();

        foreach (var ft in fundTxs)
        {
            var fund = await _context.FundAccounts.FindAsync(ft.FundId);
            if (fund != null)
            {
                fund.Balance -= ft.Amount;
                fund.UpdatedAt = now;
            }
        }
        _context.FundTransactions.RemoveRange(fundTxs);

        // 4. Откат транзакций реального счёта (только Income — т.к. старые Expense не списывали реальный баланс)
        var balanceTxs = await _context.BalanceTransactions
            .Where(bt => bt.OrderId == order.Id)
            .ToListAsync();

        foreach (var bt in balanceTxs.Where(t => t.TransactionType == "Income"))
        {
            var balance = await _context.Balances.FindAsync(bt.BalanceId);
            if (balance != null)
            {
                balance.Amount -= bt.Amount;
                balance.UpdatedAt = now;
            }
        }
        _context.BalanceTransactions.RemoveRange(balanceTxs);
    }

    private async Task NotifyWorkersAsync(Order order, HashSet<int> workerIds)
    {
        if (workerIds.Count == 0) return;

        var carInfo = order.Vehicle != null
            ? $"{order.Vehicle.CarManufacturer} {order.Vehicle.CarModel}"
            : (order.Client?.CarManufacturer != null && order.Client?.CarModel != null
                ? $"{order.Client.CarManufacturer} {order.Client.CarModel}"
                : "автомобиль");

        var plateInfo = order.Vehicle?.VehicleRegistrationPlate ?? order.Client?.VehicleRegistrationPlate;
        var carDescription = plateInfo != null ? $"{carInfo} ({plateInfo})" : carInfo;

        foreach (var workerId in workerIds)
        {
            await _notificationService.CreateAsync(new CreateNotificationDto
            {
                UserId = workerId,
                OrderId = order.Id,
                Title = "Новое назначение на заказ",
                Message = $"Вы назначены на работу с {carDescription}. Клиент: {order.Client?.Name ?? "Неизвестен"}. Заказ #{order.Id}"
            });
        }
    }

    private static OrderDto MapToDto(Order o)
    {
        return new OrderDto
        {
            Id = o.Id,
            ClientId = o.ClientId,
            ClientName = o.Client?.Name ?? string.Empty,
            ClientPhone = o.Client?.PhoneNumber,
            CarManufacturer = o.Vehicle != null ? o.Vehicle.CarManufacturer : o.Client?.CarManufacturer,
            CarModel = o.Vehicle != null ? o.Vehicle.CarModel : o.Client?.CarModel,
            CarColor = o.Vehicle != null ? o.Vehicle.CarColor : o.Client?.CarColor,
            VehicleRegistrationPlate = o.Vehicle != null ? o.Vehicle.VehicleRegistrationPlate : o.Client?.VehicleRegistrationPlate,
            Status = o.Status,
            TotalAmount = o.TotalAmount ?? 0m,
            TotalCost = o.TotalCost ?? 0m,
            Profit = o.Profit ?? 0m,
            WorkerSalary = o.Orderworkers.Sum(ow => ow.EarnedAmount ?? 0m),
            ConsumablesTotal = o.Orderservices.Sum(os => os.ConsumablesCost),
            ReserveTotal = o.Orderservices.Sum(os => os.ReserveAmount),
            Partner1Total = o.Orderservices.Sum(os => os.P1Amount),
            Partner2Total = o.Orderservices.Sum(os => os.P2Amount),
            Partner3Total = o.Orderservices.Sum(os => os.P3Amount),
            PaymentType = o.PaymentType,
            AcquiringFee = o.AcquiringFee,
            OverheadAmount = o.OverheadAmount,
            ManualConsumablesCost = o.ManualConsumablesCost,
            OrderDate = o.OrderDate ?? DateTime.MinValue,
            CompletedAt = o.CompletedAt,
            Workers = o.Orderworkers.Select(MapWorkerDto).ToList(),
            Services = o.Orderservices.Select(os => new OrderServiceDetailDto
            {
                Id = os.Id,
                ServiceId = os.ServiceId,
                ServiceName = os.Service?.Name ?? string.Empty,
                CustomPrice = os.CustomPrice,
                ConsumablesPercent = os.ConsumablesPercent,
                ConsumablesCost = os.ConsumablesCost,
                IsManualConsumables = os.IsManualConsumables,
                AcquiringFeeAmount = os.AcquiringFeeAmount,
                TotalWorkerPercent = os.TotalWorkerPercent,
                WorkerSplitMode = os.WorkerSplitMode,
                P1Percent = os.P1Percent,
                P2Percent = os.P2Percent,
                P3Percent = os.P3Percent,
                ReservePercent = os.ReservePercent,
                P1Amount = os.P1Amount,
                P2Amount = os.P2Amount,
                P3Amount = os.P3Amount,
                ReserveAmount = os.ReserveAmount,
                Workers = o.Orderworkers
                    .Where(w => w.OrderServiceId == os.Id)
                    .Select(MapWorkerDto)
                    .ToList()
            }).ToList(),
            InventoryUsages = o.Orderinventoryusages.Select(oiu => new OrderInventoryUsageDetailDto
            {
                Id = oiu.Id,
                InventoryItemId = oiu.InventoryItemId,
                InventoryItemName = oiu.InventoryItem?.Name ?? string.Empty,
                QuantityUsed = oiu.QuantityUsed,
                Unit = oiu.InventoryItem?.Unit.ToString() ?? string.Empty,
                CostPrice = oiu.InventoryItem?.CostPrice ?? 0m
            }).ToList()
        };
    }

    private static OrderWorkerDto MapWorkerDto(OrderWorker ow) => new()
    {
        Id = ow.Id,
        OrderServiceId = ow.OrderServiceId,
        UserId = ow.UserId,
        Username = ow.User?.Username ?? string.Empty,
        Name = ow.User?.Name,
        CommissionPercent = ow.CommissionPercent,
        EarnedAmount = ow.EarnedAmount,
        PaymentType = ow.PaymentType,
        FixedAmount = ow.FixedAmount
    };
}
