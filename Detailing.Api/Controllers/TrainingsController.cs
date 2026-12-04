using Detailing.Core.DTOs.Training;
using Detailing.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TrainingsController : ControllerBase
{
    private readonly ITrainingService _trainingService;

    public TrainingsController(ITrainingService trainingService)
    {
        _trainingService = trainingService;
    }

    [HttpGet]
    public async Task<ActionResult<List<TrainingIncomeDto>>> GetAll(
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null)
    {
        var trainings = await _trainingService.GetAllAsync(from, to);
        return Ok(trainings);
    }

    [Authorize(Roles = "Owner,Admin,Accountant")]
    [HttpPost]
    public async Task<ActionResult<TrainingIncomeDto>> Create([FromBody] CreateTrainingIncomeDto dto)
    {
        try
        {
            var created = await _trainingService.CreateAsync(dto);
            return Ok(created);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner,Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await _trainingService.DeleteAsync(id);
        if (!deleted) return NotFound();
        return NoContent();
    }
}
