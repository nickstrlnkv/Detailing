using Detailing.Core.DTOs.Partner;

namespace Detailing.Core.Interfaces;

public interface IPartnerService
{
    Task<PartnerSetupStatusDto> GetSetupStatusAsync();
    Task<PartnerSetupStatusDto> CompleteInitialSetupAsync(InitialPartnerSetupDto dto);
    Task<List<PartnerDto>> GetAllAsync();
    Task<PartnerDto> UpdateAsync(int id, UpdatePartnerDto dto);
    Task<PartnerTransactionDto> PayoutAsync(int partnerId, PartnerPayoutDto dto);
    Task<List<PartnerTransactionDto>> GetTransactionsAsync(int? partnerId = null, DateTime? from = null, DateTime? to = null);
    Task<List<PartnerPersonalExpenseDto>> GetPersonalExpensesAsync(int? partnerId = null, bool? onlyPending = null);
    Task<PartnerPersonalExpenseDto> AddPersonalExpenseAsync(CreatePartnerPersonalExpenseDto dto);
    Task<PartnerPersonalExpenseDto> ReimbursePersonalExpenseAsync(int expenseId, ReimbursePersonalExpenseDto dto);
}
