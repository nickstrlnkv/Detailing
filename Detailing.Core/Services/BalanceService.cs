using Detailing.Core.Data;
using Detailing.Core.DTOs.Balance;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Detailing.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class BalanceService : IBalanceService
{
    private readonly DetailingDatabaseContext _context;

    public BalanceService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<List<BalanceDto>> GetAllBalancesAsync()
    {
        var balances = await _context.Balances
            .OrderBy(b => b.PaymentType)
            .ToListAsync();

        return balances.Select(b => new BalanceDto
        {
            Id = b.Id,
            PaymentType = b.PaymentType,
            Amount = b.Amount,
            AcquiringFeePercent = b.AcquiringFeePercent,
            UpdatedAt = b.UpdatedAt
        }).ToList();
    }

    public async Task<List<BalanceTransactionDto>> GetTransactionsAsync(DateTime? from = null, DateTime? to = null)
    {
        var query = _context.BalanceTransactions
            .Include(bt => bt.User)
            .Include(bt => bt.Order)
            .AsQueryable();

        if (from.HasValue)
        {
            query = query.Where(bt => bt.CreatedAt >= from.Value);
        }

        if (to.HasValue)
        {
            // Включаем весь конечный день (до 23:59:59)
            var toInclusive = to.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(bt => bt.CreatedAt <= toInclusive);
        }

        var transactions = await query
            .OrderByDescending(bt => bt.CreatedAt)
            .ToListAsync();

        return transactions.Select(bt => new BalanceTransactionDto
        {
            Id = bt.Id,
            BalanceId = bt.BalanceId,
            PaymentType = bt.PaymentType,
            Amount = bt.Amount,
            TransactionType = bt.TransactionType,
            Description = bt.Description,
            UserId = bt.UserId,
            Username = bt.User?.Username,
            Name = bt.User?.Name,
            OrderId = bt.OrderId,
            CreatedAt = bt.CreatedAt
        }).ToList();
    }

    public async Task<BalanceTransactionDto> PaySalaryAsync(PaySalaryDto paySalaryDto)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            // Get user
            var user = await _context.Users.FindAsync(paySalaryDto.UserId);
            if (user == null)
            {
                throw new Exception("User not found");
            }

            // Check if user has enough balance
            if (user.Balance < paySalaryDto.Amount)
            {
                throw new Exception("Insufficient user balance");
            }

            // Get balance by payment type
            var balance = await _context.Balances
                .FirstOrDefaultAsync(b => b.PaymentType == paySalaryDto.PaymentType.ToString());

            if (balance == null)
            {
                throw new Exception("Balance not found for the specified payment type");
            }

            // Check if balance has enough funds
            if (balance.Amount < paySalaryDto.Amount)
            {
                throw new Exception("Insufficient balance funds");
            }

            // Deduct from balance
            balance.Amount -= paySalaryDto.Amount;
            balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

            // Deduct from user balance
            user.Balance -= paySalaryDto.Amount;

            // Create transaction record
            var balanceTransaction = new BalanceTransaction
            {
                BalanceId = balance.Id,
                PaymentType = paySalaryDto.PaymentType.ToString(),
                Amount = -paySalaryDto.Amount, // Negative for expense
                TransactionType = "SalaryPayment",
                Description = paySalaryDto.Description ?? $"Выдача зарплаты пользователю {user.Username}",
                UserId = paySalaryDto.UserId,
                CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
            };

            _context.BalanceTransactions.Add(balanceTransaction);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return new BalanceTransactionDto
            {
                Id = balanceTransaction.Id,
                BalanceId = balanceTransaction.BalanceId,
                PaymentType = balanceTransaction.PaymentType,
                Amount = balanceTransaction.Amount,
                TransactionType = balanceTransaction.TransactionType,
                Description = balanceTransaction.Description,
                UserId = balanceTransaction.UserId,
                Username = user.Username,
                OrderId = balanceTransaction.OrderId,
                CreatedAt = balanceTransaction.CreatedAt
            };
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<BalanceDto> UpdateBalanceAsync(int balanceId, decimal amount)
    {
        var balance = await _context.Balances.FindAsync(balanceId);
        if (balance == null)
        {
            throw new Exception("Balance not found");
        }

        balance.Amount = amount;
        balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

        await _context.SaveChangesAsync();

        return new BalanceDto
        {
            Id = balance.Id,
            PaymentType = balance.PaymentType,
            Amount = balance.Amount,
            AcquiringFeePercent = balance.AcquiringFeePercent,
            UpdatedAt = balance.UpdatedAt
        };
    }

    public async Task<BalanceDto> UpdateAcquiringFeeAsync(int balanceId, decimal feePercent)
    {
        var balance = await _context.Balances.FindAsync(balanceId);
        if (balance == null)
        {
            throw new Exception("Balance not found");
        }

        balance.AcquiringFeePercent = feePercent;
        balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

        await _context.SaveChangesAsync();

        return new BalanceDto
        {
            Id = balance.Id,
            PaymentType = balance.PaymentType,
            Amount = balance.Amount,
            AcquiringFeePercent = balance.AcquiringFeePercent,
            UpdatedAt = balance.UpdatedAt
        };
    }
}
