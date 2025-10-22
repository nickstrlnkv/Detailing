using Detailing.Core.Data;
using Detailing.Core.DTOs.Inventory;
using Detailing.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class InventoryService
{
    private readonly DetailingDatabaseContext _context;

    public InventoryService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public List<InventoryItemDto> GetAll()
    {
        return _context.InventoryItems
            .Select(i => new InventoryItemDto
            {
                Id = i.Id,
                Name = i.Name,
                Quantity = i.Quantity ?? 0,
                Unit = i.Unit,
                CostPrice = i.CostPrice,
                PaymentType = i.PaymentType,
                CreatedAt = i.CreatedAt ?? DateTime.MinValue,

            }).ToList();
    }

    public InventoryItemDto? GetById(int id)
    {
        return _context.InventoryItems
            .Where(i => i.Id == id)
            .Select(i => new InventoryItemDto
            {
                Id = i.Id,
                Name = i.Name,
                Quantity = i.Quantity ?? 0,
                Unit = i.Unit,
                CostPrice = i.CostPrice,
                PaymentType = i.PaymentType,
                CreatedAt = i.CreatedAt ?? DateTime.MinValue,
            })
            .FirstOrDefault();
    }

    public InventoryItemDto Create(CreateInventoryItemDto dto)
    {
        var item = new InventoryItem
        {
            Name = dto.Name,
            Quantity = dto.Quantity,
            Unit = dto.Unit,
            CostPrice = dto.CostPrice,
            PaymentType = dto.PaymentType,
        };

        _context.InventoryItems.Add(item);

        // Если указан тип оплаты, списываем деньги с баланса
        if (!string.IsNullOrEmpty(dto.PaymentType))
        {
            var balance = _context.Balances.FirstOrDefault(b => b.PaymentType == dto.PaymentType);
            if (balance != null)
            {
                decimal totalCost = dto.CostPrice * dto.Quantity;
                balance.Amount -= totalCost;
                balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

                // Создаем транзакцию расхода
                var transaction = new BalanceTransaction
                {
                    BalanceId = balance.Id,
                    PaymentType = dto.PaymentType,
                    Amount = -totalCost,
                    TransactionType = "Expense",
                    Description = $"Покупка расходника: {dto.Name} ({dto.Quantity} {dto.Unit})",
                    CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                };
                _context.BalanceTransactions.Add(transaction);
            }
        }

        _context.SaveChanges();

        return new InventoryItemDto
        {
            Id = item.Id,
            Name = item.Name,
            Quantity = item.Quantity ?? 0,
            Unit = item.Unit,
            CostPrice = item.CostPrice,
            PaymentType = item.PaymentType,
            CreatedAt = item.CreatedAt ?? DateTime.MinValue,
        };
    }

    public bool Update(int id, UpdateInventoryItemDto dto)
    {
        var item = _context.InventoryItems.FirstOrDefault(i => i.Id == id);
        if (item == null) return false;

        // Сохраняем старые значения для расчета разницы
        decimal oldQuantity = item.Quantity ?? 0;
        decimal oldCostPrice = item.CostPrice;
        string? oldPaymentType = item.PaymentType;

        item.Name = dto.Name;
        item.Quantity = dto.Quantity;
        item.Unit = dto.Unit;
        item.CostPrice = dto.CostPrice;
        item.PaymentType = dto.PaymentType;

        _context.SaveChanges();
        return true;
    }

    public bool Delete(int id)
    {
        var item = _context.InventoryItems.FirstOrDefault(i => i.Id == id);
        if (item == null) return false;

        _context.InventoryItems.Remove(item);
        _context.SaveChanges();
        return true;
    }
}
