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
        };

        _context.InventoryItems.Add(item);
        _context.SaveChanges();

        return new InventoryItemDto
        {
            Id = item.Id,
            Name = item.Name,
            Quantity = item.Quantity ?? 0,
            Unit = item.Unit,
            CostPrice = item.CostPrice,
            CreatedAt = item.CreatedAt ?? DateTime.MinValue,
        };
    }

    public bool Update(int id, UpdateInventoryItemDto dto)
    {
        var item = _context.InventoryItems.FirstOrDefault(i => i.Id == id);
        if (item == null) return false;

        item.Name = dto.Name;
        item.Quantity = dto.Quantity;
        item.Unit = dto.Unit;
        item.CostPrice = dto.CostPrice;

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
