using Detailing.Core.DTOs;
using Detailing.Core.DTOs.Order;
using Detailing.Core.Entities;
using Detailing.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
namespace Detailing.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrderController : ControllerBase
{
    private readonly IOrderService _service;

    public OrderController(IOrderService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var orders = await _service.GetAllAsync();
        return Ok(orders);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var order = await _service.GetByIdAsync(id);
        if (order == null)
            return NotFound();

        return Ok(order);

    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateOrderDto dto)
    {
        try
        {
            var newOrder = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = newOrder.Id }, newOrder);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, UpdateOrderDto dto)
    {
        var updated = await _service.UpdateAsync(id, dto);
        if (!updated)
            return NotFound();

        return NoContent();
    }

    [HttpPut("{id}/details")]
    public async Task<IActionResult> UpdateDetails(int id, [FromBody] UpdateOrderDetailsDto dto)
    {
        try
        {
            var updated = await _service.UpdateDetailsAsync(id, dto);
            if (!updated)
                return NotFound();

            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await _service.DeleteAsync(id);
        if (!deleted)
            return NotFound();

        return NoContent();
    }

    [HttpPost("{id}/inventory")]
    public async Task<IActionResult> AddInventoryUsage(int id, AddInventoryToOrderDto dto)
    {
        var result = await _service.AddInventoryUsageAsync(id, dto);
        if (!result)
            return NotFound();

        return NoContent();
    }

    [HttpPut("{id}/workers")]
    public async Task<IActionResult> UpdateWorkers(int id, [FromBody] UpdateOrderWorkersDto dto)
    {
        var result = await _service.UpdateWorkersAsync(id, dto);
        if (!result)
            return NotFound();

        return NoContent();
    }

    [HttpPost("{id}/services")]
    public async Task<IActionResult> AddServices(int id, AddServicesToOrderDto dto)
    {
        var result = await _service.AddServicesToOrderAsync(id, dto);
        if (!result)
            return NotFound();

        return NoContent();
    }

    [HttpDelete("{orderId}/services/{orderServiceId}")]
    public async Task<IActionResult> RemoveService(int orderId, int orderServiceId)
    {
        var result = await _service.RemoveServiceFromOrderAsync(orderId, orderServiceId);
        if (!result)
            return NotFound();

        return NoContent();
    }
}
