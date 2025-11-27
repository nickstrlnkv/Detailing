using Detailing.Core.DTOs.Balance;
using Detailing.Core.Enums;

namespace Detailing.Core.Interfaces;

public interface IBalanceService
{
    Task<List<BalanceDto>> GetAllBalancesAsync();
    Task<List<BalanceTransactionDto>> GetTransactionsAsync(DateTime? from = null, DateTime? to = null);
    Task<BalanceTransactionDto> PaySalaryAsync(PaySalaryDto dto);
    Task<BalanceDto> UpdateBalanceAsync(int balanceId, decimal amount);
    Task<BalanceDto> UpdateAcquiringFeeAsync(int balanceId, decimal feePercent);
    Task<CalculateMonthResultDto> CalculateMonthAsync(CalculateMonthDto dto);
    Task ResetAllBalancesAsync();
}
