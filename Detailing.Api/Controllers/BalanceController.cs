using Detailing.Core.DTOs.Balance;
using Detailing.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class BalanceController : ControllerBase
{
    private readonly IBalanceService _balanceService;

    public BalanceController(IBalanceService balanceService)
    {
        _balanceService = balanceService;
    }

    [HttpGet]
    public async Task<ActionResult<List<BalanceDto>>> GetAllBalances()
    {
        try
        {
            var balances = await _balanceService.GetAllBalancesAsync();
            return Ok(balances);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpGet("transactions")]
    public async Task<ActionResult<List<BalanceTransactionDto>>> GetTransactions(
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null)
    {
        try
        {
            var transactions = await _balanceService.GetTransactionsAsync(from, to);
            return Ok(transactions);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpPost("pay-salary")]
    public async Task<ActionResult<BalanceTransactionDto>> PaySalary([FromBody] PaySalaryDto paySalaryDto)
    {
        try
        {
            var transaction = await _balanceService.PaySalaryAsync(paySalaryDto);
            return Ok(transaction);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<BalanceDto>> UpdateBalance(int id, [FromBody] decimal amount)
    {
        try
        {
            var balance = await _balanceService.UpdateBalanceAsync(id, amount);
            return Ok(balance);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}/acquiring-fee")]
    public async Task<ActionResult<BalanceDto>> UpdateAcquiringFee(int id, [FromBody] decimal feePercent)
    {
        try
        {
            var balance = await _balanceService.UpdateAcquiringFeeAsync(id, feePercent);
            return Ok(balance);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("calculate-month")]
    public async Task<ActionResult<CalculateMonthResultDto>> CalculateMonth([FromBody] CalculateMonthDto dto)
    {
        try
        {
            var result = await _balanceService.CalculateMonthAsync(dto);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("reset-all")]
    public async Task<ActionResult> ResetAllBalances()
    {
        try
        {
            await _balanceService.ResetAllBalancesAsync();
            return Ok(new { message = "Все балансы обнулены" });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
