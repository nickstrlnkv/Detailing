using Detailing.Core.DTOs.Fund;
using Detailing.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class FundsController : ControllerBase
{
    private readonly IFundService _fundService;

    public FundsController(IFundService fundService)
    {
        _fundService = fundService;
    }

    [HttpGet]
    public async Task<ActionResult<List<FundAccountDto>>> GetAll()
    {
        var funds = await _fundService.GetAllFundsAsync();
        return Ok(funds);
    }

    [HttpGet("transactions")]
    public async Task<ActionResult<List<FundTransactionDto>>> GetTransactions(
        [FromQuery] string? fundCode = null,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null)
    {
        var transactions = await _fundService.GetTransactionsAsync(fundCode, from, to);
        return Ok(transactions);
    }

    [Authorize(Roles = "Owner,Admin,Accountant")]
    [HttpPost("spend")]
    public async Task<ActionResult<FundTransactionDto>> Spend([FromBody] SpendFromFundDto dto)
    {
        try
        {
            var tx = await _fundService.SpendFromFundAsync(dto);
            return Ok(tx);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
