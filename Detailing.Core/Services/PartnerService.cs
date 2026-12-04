using Detailing.Core.Data;
using Detailing.Core.DTOs.Partner;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Detailing.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class PartnerService : IPartnerService
{
    private readonly DetailingDatabaseContext _context;

    public PartnerService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<PartnerSetupStatusDto> GetSetupStatusAsync()
    {
        var settings = await _context.SystemSettings.FirstOrDefaultAsync();
        var partners = await GetAllAsync();

        return new PartnerSetupStatusDto
        {
            IsConfigured = settings?.IsPartnersConfigured ?? false,
            Partners = partners
        };
    }

    public async Task<PartnerSetupStatusDto> CompleteInitialSetupAsync(InitialPartnerSetupDto dto)
    {
        if (dto.Partners == null || dto.Partners.Count != 3)
            throw new ArgumentException("Необходимо указать ровно 3 партнёров");

        foreach (var item in dto.Partners)
        {
            if (string.IsNullOrWhiteSpace(item.DisplayName))
                throw new ArgumentException("Укажите имя для каждого партнёра");
            if (string.IsNullOrWhiteSpace(item.Username))
                throw new ArgumentException("Укажите логин для каждого партнёра");
            if (item.DefaultSharePercent < 0 || item.DefaultSharePercent > 100)
                throw new ArgumentException("Доля партнёра должна быть от 0 до 100%");
        }

        var usernames = dto.Partners.Select(p => p.Username.Trim().ToLowerInvariant()).ToList();
        if (usernames.Distinct().Count() != 3)
            throw new ArgumentException("Логины партнёров должны быть уникальными");

        var settings = await _context.SystemSettings.FirstOrDefaultAsync()
            ?? new SystemSettings
            {
                DefaultConsumablesPercent = 20m,
                DefaultWorkerPercent = 35m,
                DefaultReservePercent = 10m,
                UpdatedAt = TransactionHelper.UtcNowUnspecified()
            };

        var totalShareWithReserve = dto.Partners.Sum(p => p.DefaultSharePercent) + settings.DefaultReservePercent;
        if (Math.Abs(totalShareWithReserve - 100m) > 0.01m)
        {
            throw new ArgumentException(
                $"Сумма долей партнёров ({dto.Partners.Sum(p => p.DefaultSharePercent)}%) и кубышки ({settings.DefaultReservePercent}%) должна составлять 100%");
        }

        await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var existingPartners = await _context.Partners
                .Include(p => p.User)
                .OrderBy(p => p.SortOrder)
                .ToListAsync();

            var now = TransactionHelper.UtcNowUnspecified();

            for (int i = 0; i < 3; i++)
            {
                var input = dto.Partners[i];
                var sortOrder = input.SortOrder is >= 1 and <= 3 ? input.SortOrder : i + 1;
                var partner = existingPartners.FirstOrDefault(p => p.SortOrder == sortOrder);

                if (partner == null)
                {
                    partner = new Partner
                    {
                        SortOrder = sortOrder,
                        IsActive = true,
                        CreatedAt = now
                    };
                    _context.Partners.Add(partner);
                }

                var cleanUsername = input.Username.Trim();
                var cleanName = input.DisplayName.Trim();

                if (partner.UserId.HasValue && partner.User != null)
                {
                    if (!string.Equals(partner.User.Username, cleanUsername, StringComparison.OrdinalIgnoreCase))
                    {
                        var taken = await _context.Users.AnyAsync(u => u.Username == cleanUsername && u.Id != partner.UserId.Value);
                        if (taken)
                            throw new InvalidOperationException($"Логин '{cleanUsername}' уже занят");
                    }

                    partner.User.Username = cleanUsername;
                    partner.User.Name = cleanName;
                    partner.User.Role = UserRole.Owner;
                    if (!string.IsNullOrWhiteSpace(input.Password))
                    {
                        partner.User.PasswordHash = BCrypt.Net.BCrypt.HashPassword(input.Password);
                    }
                }
                else
                {
                    if (string.IsNullOrWhiteSpace(input.Password) || input.Password.Length < 4)
                        throw new ArgumentException($"Укажите пароль (минимум 4 символа) для партнёра {cleanName}");

                    var taken = await _context.Users.AnyAsync(u => u.Username == cleanUsername);
                    if (taken)
                        throw new InvalidOperationException($"Логин '{cleanUsername}' уже занят");

                    var user = new User
                    {
                        Username = cleanUsername,
                        Name = cleanName,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(input.Password),
                        Role = UserRole.Owner,
                        CommissionPercent = 0m,
                        Balance = 0m,
                        CreatedAt = now
                    };
                    _context.Users.Add(user);
                    await _context.SaveChangesAsync();

                    partner.UserId = user.Id;
                }

                partner.DisplayName = cleanName;
                partner.DefaultSharePercent = input.DefaultSharePercent;
            }

            if (settings.Id == 0)
            {
                _context.SystemSettings.Add(settings);
            }
            settings.IsPartnersConfigured = true;
            settings.UpdatedAt = now;

            await _context.SaveChangesAsync();
            return true;
        });

        return await GetSetupStatusAsync();
    }

    public async Task<List<PartnerDto>> GetAllAsync()
    {
        return await _context.Partners
            .Include(p => p.User)
            .OrderBy(p => p.SortOrder)
            .Select(p => new PartnerDto
            {
                Id = p.Id,
                UserId = p.UserId,
                Username = p.User != null ? p.User.Username : null,
                DisplayName = p.DisplayName,
                DefaultSharePercent = p.DefaultSharePercent,
                Balance = p.Balance,
                PersonalDebtBalance = p.PersonalDebtBalance,
                SortOrder = p.SortOrder,
                IsActive = p.IsActive
            })
            .ToListAsync();
    }

    public async Task<PartnerDto> UpdateAsync(int id, UpdatePartnerDto dto)
    {
        var partner = await _context.Partners
            .Include(p => p.User)
            .FirstOrDefaultAsync(p => p.Id == id)
            ?? throw new KeyNotFoundException("Партнёр не найден");

        if (string.IsNullOrWhiteSpace(dto.DisplayName))
            throw new ArgumentException("Имя партнёра не может быть пустым");
        if (dto.DefaultSharePercent < 0 || dto.DefaultSharePercent > 100)
            throw new ArgumentException("Доля должна быть от 0 до 100%");

        partner.DisplayName = dto.DisplayName.Trim();
        partner.DefaultSharePercent = dto.DefaultSharePercent;
        if (partner.User != null)
        {
            partner.User.Name = partner.DisplayName;
        }

        await _context.SaveChangesAsync();

        return new PartnerDto
        {
            Id = partner.Id,
            UserId = partner.UserId,
            Username = partner.User?.Username,
            DisplayName = partner.DisplayName,
            DefaultSharePercent = partner.DefaultSharePercent,
            Balance = partner.Balance,
            PersonalDebtBalance = partner.PersonalDebtBalance,
            SortOrder = partner.SortOrder,
            IsActive = partner.IsActive
        };
    }

    public async Task<PartnerTransactionDto> PayoutAsync(int partnerId, PartnerPayoutDto dto)
    {
        if (dto.Amount <= 0)
            throw new ArgumentException("Сумма выплаты должна быть больше 0");

        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var partner = await _context.Partners.FindAsync(partnerId)
                ?? throw new KeyNotFoundException("Партнёр не найден");

            if (partner.Balance < dto.Amount)
                throw new InvalidOperationException("Недостаточно средств на балансе партнёра");

            var paymentTypeStr = dto.PaymentType.ToString();
            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == paymentTypeStr)
                ?? throw new InvalidOperationException("Счёт оплаты не найден");

            if (balance.Amount < dto.Amount)
                throw new InvalidOperationException("Недостаточно средств на выбранном счёте");

            var now = TransactionHelper.UtcNowUnspecified();

            partner.Balance -= dto.Amount;
            balance.Amount -= dto.Amount;
            balance.UpdatedAt = now;

            var partnerTx = new PartnerTransaction
            {
                PartnerId = partner.Id,
                Amount = -dto.Amount,
                TransactionType = "Payout",
                PaymentType = paymentTypeStr,
                Description = dto.Description ?? $"Выплата прибыли партнёру {partner.DisplayName}",
                CreatedAt = now
            };
            _context.PartnerTransactions.Add(partnerTx);

            _context.BalanceTransactions.Add(new BalanceTransaction
            {
                BalanceId = balance.Id,
                PaymentType = paymentTypeStr,
                Amount = -dto.Amount,
                TransactionType = "Expense",
                Description = dto.Description ?? $"Выплата прибыли партнёру {partner.DisplayName}",
                UserId = partner.UserId,
                CreatedAt = now
            });

            await _context.SaveChangesAsync();

            return new PartnerTransactionDto
            {
                Id = partnerTx.Id,
                PartnerId = partner.Id,
                PartnerName = partner.DisplayName,
                Amount = partnerTx.Amount,
                TransactionType = partnerTx.TransactionType,
                PaymentType = partnerTx.PaymentType,
                Description = partnerTx.Description,
                CreatedAt = partnerTx.CreatedAt
            };
        });
    }

    public async Task<List<PartnerTransactionDto>> GetTransactionsAsync(int? partnerId = null, DateTime? from = null, DateTime? to = null)
    {
        var query = _context.PartnerTransactions
            .Include(t => t.Partner)
            .AsQueryable();

        if (partnerId.HasValue)
            query = query.Where(t => t.PartnerId == partnerId.Value);

        if (from.HasValue)
            query = query.Where(t => t.CreatedAt >= from.Value);

        if (to.HasValue)
        {
            var toInclusive = to.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(t => t.CreatedAt <= toInclusive);
        }

        return await query
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new PartnerTransactionDto
            {
                Id = t.Id,
                PartnerId = t.PartnerId,
                PartnerName = t.Partner.DisplayName,
                OrderId = t.OrderId,
                OrderServiceId = t.OrderServiceId,
                Amount = t.Amount,
                TransactionType = t.TransactionType,
                PaymentType = t.PaymentType,
                Description = t.Description,
                CreatedAt = t.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<List<PartnerPersonalExpenseDto>> GetPersonalExpensesAsync(int? partnerId = null, bool? onlyPending = null)
    {
        var query = _context.PartnerPersonalExpenses
            .Include(e => e.Partner)
            .AsQueryable();

        if (partnerId.HasValue)
            query = query.Where(e => e.PartnerId == partnerId.Value);

        if (onlyPending == true)
            query = query.Where(e => !e.IsReimbursed);

        return await query
            .OrderByDescending(e => e.ExpenseDate)
            .ThenByDescending(e => e.Id)
            .Select(e => new PartnerPersonalExpenseDto
            {
                Id = e.Id,
                PartnerId = e.PartnerId,
                PartnerName = e.Partner.DisplayName,
                Amount = e.Amount,
                Description = e.Description,
                ExpenseDate = e.ExpenseDate,
                IsReimbursed = e.IsReimbursed,
                ReimbursedAt = e.ReimbursedAt,
                ReimbursedPaymentType = e.ReimbursedPaymentType,
                CreatedAt = e.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<PartnerPersonalExpenseDto> AddPersonalExpenseAsync(CreatePartnerPersonalExpenseDto dto)
    {
        if (dto.Amount <= 0)
            throw new ArgumentException("Сумма расхода должна быть больше 0");

        var partner = await _context.Partners.FindAsync(dto.PartnerId)
            ?? throw new KeyNotFoundException("Партнёр не найден");

        var now = TransactionHelper.UtcNowUnspecified();
        var expenseDate = dto.ExpenseDate.HasValue
            ? DateTime.SpecifyKind(dto.ExpenseDate.Value, DateTimeKind.Unspecified)
            : now;

        var expense = new PartnerPersonalExpense
        {
            PartnerId = partner.Id,
            Amount = dto.Amount,
            Description = dto.Description,
            ExpenseDate = expenseDate,
            IsReimbursed = false,
            CreatedAt = now
        };

        partner.PersonalDebtBalance += dto.Amount;

        _context.PartnerPersonalExpenses.Add(expense);
        await _context.SaveChangesAsync();

        return new PartnerPersonalExpenseDto
        {
            Id = expense.Id,
            PartnerId = partner.Id,
            PartnerName = partner.DisplayName,
            Amount = expense.Amount,
            Description = expense.Description,
            ExpenseDate = expense.ExpenseDate,
            IsReimbursed = expense.IsReimbursed,
            ReimbursedAt = expense.ReimbursedAt,
            ReimbursedPaymentType = expense.ReimbursedPaymentType,
            CreatedAt = expense.CreatedAt
        };
    }

    public async Task<PartnerPersonalExpenseDto> ReimbursePersonalExpenseAsync(int expenseId, ReimbursePersonalExpenseDto dto)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var expense = await _context.PartnerPersonalExpenses
                .Include(e => e.Partner)
                .FirstOrDefaultAsync(e => e.Id == expenseId)
                ?? throw new KeyNotFoundException("Запись о личной трате не найдена");

            if (expense.IsReimbursed)
                throw new InvalidOperationException("Эта трата уже возмещена");

            var consumablesFund = await _context.FundAccounts
                .FirstOrDefaultAsync(f => f.Code == "ConsumablesAndRent")
                ?? throw new InvalidOperationException("Фонд расходников не найден");

            if (consumablesFund.Balance < expense.Amount)
                throw new InvalidOperationException(
                    $"Недостаточно средств в фонде расходников (доступно {consumablesFund.Balance:F2}₽, требуется {expense.Amount:F2}₽)");

            var paymentTypeStr = dto.PaymentType.ToString();
            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == paymentTypeStr)
                ?? throw new InvalidOperationException("Счёт оплаты не найден");

            if (balance.Amount < expense.Amount)
                throw new InvalidOperationException("Недостаточно средств на выбранном счёте");

            var now = TransactionHelper.UtcNowUnspecified();

            expense.IsReimbursed = true;
            expense.ReimbursedAt = now;
            expense.ReimbursedPaymentType = paymentTypeStr;

            expense.Partner.PersonalDebtBalance = Math.Max(0m, expense.Partner.PersonalDebtBalance - expense.Amount);

            consumablesFund.Balance -= expense.Amount;
            consumablesFund.UpdatedAt = now;

            balance.Amount -= expense.Amount;
            balance.UpdatedAt = now;

            var desc = dto.Description
                ?? $"Возмещение личных трат партнёру {expense.Partner.DisplayName}" +
                   (!string.IsNullOrWhiteSpace(expense.Description) ? $": {expense.Description}" : "");

            _context.FundTransactions.Add(new FundTransaction
            {
                FundId = consumablesFund.Id,
                Amount = -expense.Amount,
                TransactionType = "Expense",
                Category = "PersonalReimbursement",
                PaymentType = paymentTypeStr,
                Description = desc,
                CreatedAt = now
            });

            _context.BalanceTransactions.Add(new BalanceTransaction
            {
                BalanceId = balance.Id,
                PaymentType = paymentTypeStr,
                Amount = -expense.Amount,
                TransactionType = "Expense",
                Description = desc,
                UserId = expense.Partner.UserId,
                CreatedAt = now
            });

            await _context.SaveChangesAsync();

            return new PartnerPersonalExpenseDto
            {
                Id = expense.Id,
                PartnerId = expense.PartnerId,
                PartnerName = expense.Partner.DisplayName,
                Amount = expense.Amount,
                Description = expense.Description,
                ExpenseDate = expense.ExpenseDate,
                IsReimbursed = expense.IsReimbursed,
                ReimbursedAt = expense.ReimbursedAt,
                ReimbursedPaymentType = expense.ReimbursedPaymentType,
                CreatedAt = expense.CreatedAt
            };
        });
    }
}
