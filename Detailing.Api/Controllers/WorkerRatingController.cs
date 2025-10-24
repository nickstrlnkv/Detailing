using Detailing.Core.DTOs.WorkerRating;
using Detailing.Core.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class WorkerRatingController : ControllerBase
{
    private readonly WorkerRatingService _ratingService;

    public WorkerRatingController(WorkerRatingService ratingService)
    {
        _ratingService = ratingService;
    }

    [HttpGet("worker/{workerId}")]
    public async Task<IActionResult> GetByWorkerId(int workerId)
    {
        var ratings = await _ratingService.GetRatingsByWorkerIdAsync(workerId);
        return Ok(ratings);
    }

    [HttpGet("order/{orderId}")]
    public async Task<IActionResult> GetByOrderId(int orderId)
    {
        var ratings = await _ratingService.GetRatingsByOrderIdAsync(orderId);
        return Ok(ratings);
    }

    [HttpGet("worker/{workerId}/average")]
    public async Task<IActionResult> GetAverageRating(int workerId)
    {
        var average = await _ratingService.GetAverageRatingAsync(workerId);
        return Ok(new { averageRating = average });
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateWorkerRatingDto dto)
    {
        try
        {
            var rating = await _ratingService.CreateRatingAsync(dto);
            return CreatedAtAction(nameof(GetByOrderId), new { orderId = rating.OrderId }, rating);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Owner,Admin")]
    public async Task<IActionResult> Update(int id, UpdateWorkerRatingDto dto)
    {
        try
        {
            var rating = await _ratingService.UpdateRatingAsync(id, dto);
            return Ok(rating);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
