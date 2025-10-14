using Detailing.Core.Data;
using Detailing.Core.DTOs.Inventory;
using Detailing.Core.Enums;
using Detailing.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InventoryController : ControllerBase
{
    private readonly InventoryService _inventoryService;

    public InventoryController(InventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        return Ok(_inventoryService.GetAll());
    }

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var item = _inventoryService.GetById(id);
        if (item == null) return NotFound();
        return Ok(item);
    }

    [HttpPost]
    public IActionResult Create(CreateInventoryItemDto dto)
    {
        var created  = _inventoryService.Create(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, UpdateInventoryItemDto dto)
    {
        var success = _inventoryService.Update(id, dto);
        if (!success) return NotFound();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        var success = _inventoryService.Delete(id);
        if (!success) return NotFound();
        return NoContent();
    }

    [HttpGet("units")]
    public IActionResult GetUnits()
    {
        var units = Enum.GetNames(typeof(UnitType));
        return Ok(units);
    }

}
