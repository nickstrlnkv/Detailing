using Detailing.Core.DTOs.Fund;

namespace Detailing.Core.Interfaces;

public interface IFundService
{
    Task<List<FundAccountDto>> GetAllFundsAsync();
    Task<List<FundTransactionDto>> GetTransactionsAsync(string? fundCode = null, DateTime? from = null, DateTime? to = null);
    Task<FundTransactionDto> SpendFromFundAsync(SpendFromFundDto dto);
}
