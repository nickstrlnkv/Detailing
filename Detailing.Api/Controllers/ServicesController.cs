using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Detailing.Core.Interfaces;
using Detailing.Core.DTOs;
using Detailing.Core.Entities;


namespace Detailing.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ServicesController : ControllerBase
{
    private readonly IServiceService _serviceService;

    public ServicesController(IServiceService serviceService)
    {
        _serviceService = serviceService;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var services = _serviceService.GetAll();
        return Ok(services);
    }

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var service = _serviceService.GetById(id);
        if (service == null) return NotFound();
        return Ok(service);
    }

    [HttpPost]
    public IActionResult Create(CreateServiceDto dto)
    {
        var services = _serviceService.Create(dto);
        return CreatedAtAction(nameof(GetById), new { id = services }, services);
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, UpdateServiceDto dto)
    {
        try
        {
            _serviceService.Update(id, dto);
            return NoContent();
        }
        catch (Exception e)
        {
            return NotFound(e.Message);
        }
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id, UpdateServiceDto dto)
    {
        try
        {
            _serviceService.Delete(id);
            return NoContent();
        }
        catch (Exception e)
        {
            return NotFound(e.Message);
        }
    }

}
