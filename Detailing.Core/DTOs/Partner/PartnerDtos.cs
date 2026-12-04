using Detailing.Core.Enums;

namespace Detailing.Core.DTOs.Partner;

public class PartnerDto
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public string? Username { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public decimal DefaultSharePercent { get; set; }
    public decimal Balance { get; set; }
    public decimal PersonalDebtBalance { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; }
}

public class PartnerSetupStatusDto
{
    public bool IsConfigured { get; set; }
    public List<PartnerDto> Partners { get; set; } = new();
}

public class InitialPartnerSetupDto
{
    public List<InitialPartnerItemDto> Partners { get; set; } = new();
}

public class AppSetupStatusDto
{
    public bool IsActivated { get; set; }
    public bool IsPartnersConfigured { get; set; }
    public decimal DefaultConsumablesPercent { get; set; }
    public decimal DefaultWorkerPercent { get; set; }
    public decimal DefaultReservePercent { get; set; }
    public List<PartnerDto> Partners { get; set; } = new();
}

public class CompleteInitialAppSetupDto
{
    public string ActivationKey { get; set; } = string.Empty;
    public decimal DefaultConsumablesPercent { get; set; } = 20m;
    public decimal DefaultWorkerPercent { get; set; } = 35m;
    public decimal DefaultReservePercent { get; set; } = 10m;
    public List<InitialPartnerItemDto> Partners { get; set; } = new();
}

public class InitialPartnerItemDto
{
    public int SortOrder { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public decimal DefaultSharePercent { get; set; } = 30m;
}

public class UpdatePartnerDto
{
    public string DisplayName { get; set; } = string.Empty;
    public decimal DefaultSharePercent { get; set; }
}

public class PartnerPayoutDto
{
    public decimal Amount { get; set; }
    public PaymentType PaymentType { get; set; }
    public string? Description { get; set; }
}

public class PartnerTransactionDto
{
    public int Id { get; set; }
    public int PartnerId { get; set; }
    public string PartnerName { get; set; } = string.Empty;
    public int? OrderId { get; set; }
    public int? OrderServiceId { get; set; }
    public decimal Amount { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public string? PaymentType { get; set; }
    public string? Description { get; set; }
    public DateTime? CreatedAt { get; set; }
}

public class PartnerPersonalExpenseDto
{
    public int Id { get; set; }
    public int PartnerId { get; set; }
    public string PartnerName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string? Description { get; set; }
    public DateTime ExpenseDate { get; set; }
    public bool IsReimbursed { get; set; }
    public DateTime? ReimbursedAt { get; set; }
    public string? ReimbursedPaymentType { get; set; }
    public DateTime? CreatedAt { get; set; }
}

public class CreatePartnerPersonalExpenseDto
{
    public int PartnerId { get; set; }
    public decimal Amount { get; set; }
    public string? Description { get; set; }
    public DateTime? ExpenseDate { get; set; }
}

public class ReimbursePersonalExpenseDto
{
    public PaymentType PaymentType { get; set; }
    public string? Description { get; set; }
}
