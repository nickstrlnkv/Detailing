using Detailing.Core.Data;
using Detailing.Core.DTOs.Training;
using Detailing.Core.Entities;
using Detailing.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class TrainingService : ITrainingService
{
    private readonly DetailingDatabaseContext _context;

    public TrainingService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<List<TrainingIncomeDto>> GetAllAsync(DateTime? from = null, DateTime? to = null)
    {
        var query = _context.TrainingIncomes.AsQueryable();

        if (from.HasValue)
            query = query.Where(t => t.TrainingDate >= from.Value);

        if (to.HasValue)
        {
            var toInclusive = to.Value.Date.AddDays(1).AddTicks(-1);
            query = query.Where(t => t.TrainingDate <= toInclusive);
        }

        return await query
            .OrderByDescending(t => t.TrainingDate)
            .ThenByDescending(t => t.Id)
            .Select(t => new TrainingIncomeDto
            {
                Id = t.Id,
                Amount = t.Amount,
                PaymentType = t.PaymentType,
                TargetCategory = t.TargetCategory,
                Description = t.Description,
                TrainingDate = t.TrainingDate,
                CreatedAt = t.CreatedAt
            })
            .ToListAsync();
    }

    public async Task<TrainingIncomeDto> CreateAsync(CreateTrainingIncomeDto dto)
    {
        if (dto.Amount <= 0)
            throw new ArgumentException("Сумма за обучение должна быть больше 0");

        var allowedTargets = new[] { "Rent", "Utilities", "Consumables" };
        if (!allowedTargets.Contains(dto.TargetCategory))
            throw new ArgumentException("Категория назначения должна быть Rent, Utilities или Consumables");

        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var now = TransactionHelper.UtcNowUnspecified();
            var trainingDate = dto.TrainingDate.HasValue
                ? DateTime.SpecifyKind(dto.TrainingDate.Value, DateTimeKind.Unspecified)
                : now;
            var paymentTypeStr = dto.PaymentType.ToString();

            var training = new TrainingIncome
            {
                Amount = dto.Amount,
                PaymentType = paymentTypeStr,
                TargetCategory = dto.TargetCategory,
                Description = dto.Description,
                TrainingDate = trainingDate,
                CreatedAt = now
            };
            _context.TrainingIncomes.Add(training);

            // Увеличиваем реальный счёт (по умолчанию Расчётный счёт), но с типом TrainingIncome (не доход детейлинга)
            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == paymentTypeStr);
            if (balance != null)
            {
                balance.Amount += dto.Amount;
                balance.UpdatedAt = now;

                _context.BalanceTransactions.Add(new BalanceTransaction
                {
                    BalanceId = balance.Id,
                    PaymentType = paymentTypeStr,
                    Amount = dto.Amount,
                    TransactionType = "TrainingIncome",
                    Description = $"Обучение ({TranslateCategory(dto.TargetCategory)})" +
                                  (!string.IsNullOrWhiteSpace(dto.Description) ? $": {dto.Description}" : ""),
                    CreatedAt = now
                });
            }

            // Пополняем Фонд расходников, аренды и коммуналки
            var fund = await _context.FundAccounts.FirstOrDefaultAsync(f => f.Code == "ConsumablesAndRent");
            if (fund != null)
            {
                fund.Balance += dto.Amount;
                fund.UpdatedAt = now;

                _context.FundTransactions.Add(new FundTransaction
                {
                    FundId = fund.Id,
                    Amount = dto.Amount,
                    TransactionType = "Income",
                    Category = "Training",
                    PaymentType = paymentTypeStr,
                    Description = $"Обучение → {TranslateCategory(dto.TargetCategory)}" +
                                  (!string.IsNullOrWhiteSpace(dto.Description) ? $": {dto.Description}" : ""),
                    CreatedAt = now
                });
            }

            await _context.SaveChangesAsync();

            return new TrainingIncomeDto
            {
                Id = training.Id,
                Amount = training.Amount,
                PaymentType = training.PaymentType,
                TargetCategory = training.TargetCategory,
                Description = training.Description,
                TrainingDate = training.TrainingDate,
                CreatedAt = training.CreatedAt
            };
        });
    }

    public async Task<bool> DeleteAsync(int id)
    {
        return await TransactionHelper.ExecuteInTransactionAsync(_context, async () =>
        {
            var training = await _context.TrainingIncomes.FindAsync(id);
            if (training == null) return false;

            var now = TransactionHelper.UtcNowUnspecified();

            var balance = await _context.Balances.FirstOrDefaultAsync(b => b.PaymentType == training.PaymentType);
            if (balance != null)
            {
                balance.Amount -= training.Amount;
                balance.UpdatedAt = now;

                _context.BalanceTransactions.Add(new BalanceTransaction
                {
                    BalanceId = balance.Id,
                    PaymentType = training.PaymentType,
                    Amount = -training.Amount,
                    TransactionType = "TrainingIncome",
                    Description = $"Отмена записи об обучении #{training.Id}",
                    CreatedAt = now
                });
            }

            var fund = await _context.FundAccounts.FirstOrDefaultAsync(f => f.Code == "ConsumablesAndRent");
            if (fund != null)
            {
                fund.Balance -= training.Amount;
                fund.UpdatedAt = now;

                _context.FundTransactions.Add(new FundTransaction
                {
                    FundId = fund.Id,
                    Amount = -training.Amount,
                    TransactionType = "Expense",
                    Category = "Training",
                    PaymentType = training.PaymentType,
                    Description = $"Отмена записи об обучении #{training.Id}",
                    CreatedAt = now
                });
            }

            _context.TrainingIncomes.Remove(training);
            await _context.SaveChangesAsync();
            return true;
        });
    }

    private static string TranslateCategory(string category) => category switch
    {
        "Rent" => "Аренда",
        "Utilities" => "Коммуналка",
        "Consumables" => "Расходники",
        _ => category
    };
}
