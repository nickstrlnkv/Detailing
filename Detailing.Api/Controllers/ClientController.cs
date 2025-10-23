using Detailing.Core.DTOs;
using Detailing.Core.DTOs.Client;
using Detailing.Core.Entities;
using Detailing.Core.Interfaces;
using Detailing.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ClientController : ControllerBase
{
    private readonly IClientService _clientService;

    public ClientController(IClientService clientService)
    {
        _clientService = clientService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search = null)
    {
        var clients = await _clientService.GetAllAsync(search);
        return Ok(clients);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var client = await _clientService.GetByIdAsync(id);
        if (client == null)
            return NotFound();

        return Ok(client);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateClientDto dto)
    {
        var created = await _clientService.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateClientDto dto)
    {
        var updated = await _clientService.UpdateAsync(id, dto);
        if (updated == null)
            return NotFound();

        return Ok(updated);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _clientService.DeleteAsync(id);
        if (!result)
            return NotFound();

        return NoContent();
    }

    [HttpGet("{clientId}/vehicles")]
    public async Task<IActionResult> GetClientVehicles(int clientId)
    {
        var vehicles = await _clientService.GetClientVehiclesAsync(clientId);
        return Ok(vehicles);
    }

    [HttpPost("{clientId}/vehicles")]
    public async Task<IActionResult> AddVehicle(int clientId, [FromBody] CreateClientVehicleDto dto)
    {
        var vehicle = await _clientService.AddVehicleAsync(clientId, dto);
        return Ok(vehicle);
    }

    [HttpPut("vehicles/{vehicleId}")]
    public async Task<IActionResult> UpdateVehicle(int vehicleId, [FromBody] CreateClientVehicleDto dto)
    {
        var vehicle = await _clientService.UpdateVehicleAsync(vehicleId, dto);
        if (vehicle == null)
            return NotFound();

        return Ok(vehicle);
    }

    [HttpDelete("vehicles/{vehicleId}")]
    public async Task<IActionResult> DeleteVehicle(int vehicleId)
    {
        var result = await _clientService.DeleteVehicleAsync(vehicleId);
        if (!result)
            return NotFound();

        return NoContent();
    }
}
