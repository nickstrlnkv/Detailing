using Detailing.Core.DTOs.Partner;
using Detailing.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Detailing.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class PartnersController : ControllerBase
{
    private readonly IPartnerService _partnerService;

    public PartnersController(IPartnerService partnerService)
    {
        _partnerService = partnerService;
    }

    [HttpGet("setup-status")]
    public async Task<ActionResult<PartnerSetupStatusDto>> GetSetupStatus()
    {
        var status = await _partnerService.GetSetupStatusAsync();
        return Ok(status);
    }

    [Authorize(Roles = "Owner,Admin")]
    [HttpPost("initial-setup")]
    public async Task<ActionResult<PartnerSetupStatusDto>> CompleteInitialSetup([FromBody] InitialPartnerSetupDto dto)
    {
        try
        {
            var result = await _partnerService.CompleteInitialSetupAsync(dto);
            return Ok(result);
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<ActionResult<List<PartnerDto>>> GetAll()
    {
        var partners = await _partnerService.GetAllAsync();
        return Ok(partners);
    }

    [Authorize(Roles = "Owner,Admin")]
    [HttpPut("{id}")]
    public async Task<ActionResult<PartnerDto>> Update(int id, [FromBody] UpdatePartnerDto dto)
    {
        try
        {
            var updated = await _partnerService.UpdateAsync(id, dto);
            return Ok(updated);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner,Admin")]
    [HttpPost("{id}/payout")]
    public async Task<ActionResult<PartnerTransactionDto>> Payout(int id, [FromBody] PartnerPayoutDto dto)
    {
        try
        {
            var tx = await _partnerService.PayoutAsync(id, dto);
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

    [HttpGet("transactions")]
    public async Task<ActionResult<List<PartnerTransactionDto>>> GetTransactions(
        [FromQuery] int? partnerId = null,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null)
    {
        var transactions = await _partnerService.GetTransactionsAsync(partnerId, from, to);
        return Ok(transactions);
    }

    [HttpGet("personal-expenses")]
    public async Task<ActionResult<List<PartnerPersonalExpenseDto>>> GetPersonalExpenses(
        [FromQuery] int? partnerId = null,
        [FromQuery] bool? onlyPending = null)
    {
        var expenses = await _partnerService.GetPersonalExpensesAsync(partnerId, onlyPending);
        return Ok(expenses);
    }

    [Authorize(Roles = "Owner,Admin,Accountant")]
    [HttpPost("personal-expenses")]
    public async Task<ActionResult<PartnerPersonalExpenseDto>> AddPersonalExpense([FromBody] CreatePartnerPersonalExpenseDto dto)
    {
        try
        {
            var created = await _partnerService.AddPersonalExpenseAsync(dto);
            return Ok(created);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "Owner,Admin,Accountant")]
    [HttpPost("personal-expenses/{id}/reimburse")]
    public async Task<ActionResult<PartnerPersonalExpenseDto>> ReimbursePersonalExpense(
        int id,
        [FromBody] ReimbursePersonalExpenseDto dto)
    {
        try
        {
            var updated = await _partnerService.ReimbursePersonalExpenseAsync(id, dto);
            return Ok(updated);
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
