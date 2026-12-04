using Detailing.Core.Data;
using Detailing.Core.DTOs.Fund;
using Detailing.Core.Entities;
using Detailing.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class FundService : IFundService
{
    private readonly DetailingDatabaseContext _context;

    public FundService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<List<FundAccountDto>> GetAllFundsAsync()
    {
        return await _context.FundAccounts
            .OrderBy(f => f.Id)
            .Select(f => new FundAccountDto
            {
                Id = f.Id,
                Code = f.Code,
                Name = f.Name,
                Balance = f.Balance,
                UpdatedAt = f.UpdatedAt
            })
            .ToListAsync();
    }

    public async Task<List<FundTransactionDto>> GetTransactionsAsync(string? fundCode = null, DateTime? from = null, DateTime? to = null)
    {
        var query = _context.FundTransactions
            .Include(ft => ft.Fund)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(fundCode))
            query = query.Where(ft => ft.Fund.Code == fundCode);

        if (from.HasValue)
            query = query.Where(ft => ft.CreatedAt >= from.Value);

        if (to.HasValue)
        {
            var toInclusive = to.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(ft => ft.CreatedAt <= toInclusive);
        }

        return await query
            .OrderByDescending(ft => ft.CreatedAt)
            .ThenByDescending(ft => ft.Id)
            .Select(ft => new FundTransactionDto
            {
                Id = ft.Id,
                FundId = ft.FundId,
                FundCode = ft.Fund.Code,
                FundName = ft.Fund.Name,
                Amount = ft.Amount,
                TransactionType = ft.TransactionType,
                Category = ft.Category,
                PaymentType = ft.PaymentType,
                OrderId = ft.OrderId,
                Description = ft.Description,
                CreatedAt = ft.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<FundTransactionDto> SpendFromFundAsync(SpendFromFundDto dto)
    {
        if (dto.Amount <= 0)
            throw new ArgumentException("Сумма списания должна быть больше 0");

        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var fund = await _context.FundAccounts.FirstOrDefaultAsync(f => f.Code == dto.FundCode)
                ?? throw new KeyNotFoundException($"Фонд '{dto.FundCode}' не найден");

            if (fund.Balance < dto.Amount)
                throw new InvalidOperationException($"Недостаточно средств в фонде '{fund.Name}'");

            var now = TransactionHelper.UtcNowUnspecified();
            fund.Balance -= dto.Amount;
            fund.UpdatedAt = now;

            string? paymentTypeStr = dto.PaymentType?.ToString();
            if (dto.PaymentType.HasValue)
            {
                var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == paymentTypeStr)
                    ?? throw new InvalidOperationException("Выбранный счёт оплаты не найден");

                if (balance.Amount < dto.Amount)
                    throw new InvalidOperationException("Недостаточно средств на выбранном реальном счёте");

                balance.Amount -= dto.Amount;
                balance.UpdatedAt = now;

                _context.BalanceTransactions.Add(new BalanceTransaction
                {
                    BalanceId = balance.Id,
                    PaymentType = paymentTypeStr!,
                    Amount = -dto.Amount,
                    TransactionType = "Expense",
                    Description = dto.Description ?? $"Списание из фонда '{fund.Name}'",
                    CreatedAt = now
                });
            }

            var tx = new FundTransaction
            {
                FundId = fund.Id,
                Amount = -dto.Amount,
                TransactionType = "Expense",
                Category = string.IsNullOrWhiteSpace(dto.Category) ? "ReserveExpense" : dto.Category,
                PaymentType = paymentTypeStr,
                Description = dto.Description ?? $"Списание из фонда '{fund.Name}'",
                CreatedAt = now
            };
            _context.FundTransactions.Add(tx);

            await _context.SaveChangesAsync();

            return new FundTransactionDto
            {
                Id = tx.Id,
                FundId = fund.Id,
                FundCode = fund.Code,
                FundName = fund.Name,
                Amount = tx.Amount,
                TransactionType = tx.TransactionType,
                Category = tx.Category,
                PaymentType = tx.PaymentType,
                OrderId = tx.OrderId,
                Description = tx.Description,
                CreatedAt = tx.CreatedAt
            };
        });
    }
}
