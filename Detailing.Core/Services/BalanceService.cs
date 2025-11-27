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

    public async Task<CalculateMonthResultDto> CalculateMonthAsync(CalculateMonthDto dto)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var result = new CalculateMonthResultDto
            {
                Payments = new List<SalaryPaymentDetailDto>()
            };

            // Get all workers with balance > 0
            var workers = await _context.Users
                .Where(u => u.Role == UserRole.Worker && (u.Balance ?? 0) > 0)
                .ToListAsync();

            if (workers.Count == 0)
            {
                result.TotalWorkersPaid = 0;
                result.TotalAmountPaid = 0;
                await transaction.CommitAsync();
                return result;
            }

            decimal totalPaid = 0;

            // Если указаны несколько счетов - используем новый способ
            if (dto.BalanceSources != null && dto.BalanceSources.Count > 0)
            {
                // Получаем все балансы
                var allBalances = await _context.Balances.ToListAsync();
                var balanceDict = allBalances.ToDictionary(b => b.PaymentType);

                // Создаем список доступных источников с остатками
                var availableSources = new List<(Entities.Balance balance, decimal availableAmount)>();
                foreach (var source in dto.BalanceSources)
                {
                    var paymentTypeStr = source.PaymentType.ToString();
                    if (balanceDict.TryGetValue(paymentTypeStr, out var balance))
                    {
                        // Доступная сумма = минимум из указанной суммы и текущего баланса
                        var availableAmount = Math.Min(source.Amount, balance.Amount);
                        if (availableAmount > 0)
                        {
                            availableSources.Add((balance, availableAmount));
                        }
                    }
                }

                if (availableSources.Count == 0)
                {
                    throw new Exception("Нет доступных счетов с достаточным балансом");
                }

                int sourceIndex = 0;
                decimal remainingInCurrentSource = availableSources[0].availableAmount;

                // Pay salary to each worker
                foreach (var worker in workers)
                {
                    var workerBalance = worker.Balance ?? 0;
                    if (workerBalance <= 0) continue;

                    var remainingToPay = workerBalance;
                    string? usedPaymentType = null;

                    try
                    {
                        // Распределяем выплату по счетам
                        while (remainingToPay > 0 && sourceIndex < availableSources.Count)
                        {
                            var (currentBalance, availableAmount) = availableSources[sourceIndex];
                            
                            var amountToDeduct = Math.Min(remainingToPay, remainingInCurrentSource);
                            
                            if (amountToDeduct <= 0)
                            {
                                sourceIndex++;
                                if (sourceIndex < availableSources.Count)
                                {
                                    remainingInCurrentSource = availableSources[sourceIndex].availableAmount;
                                }
                                continue;
                            }

                            // Deduct from balance
                            currentBalance.Amount -= amountToDeduct;
                            currentBalance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
                            remainingInCurrentSource -= amountToDeduct;

                            // Deduct from user balance (только один раз)
                            if (remainingToPay == workerBalance)
                            {
                                worker.Balance = 0;
                            }

                            // Create transaction record
                            var balanceTransaction = new BalanceTransaction
                            {
                                BalanceId = currentBalance.Id,
                                PaymentType = currentBalance.PaymentType,
                                Amount = -amountToDeduct, // Negative for expense
                                TransactionType = "SalaryPayment",
                                Description = dto.Description ?? $"Выдача зарплаты пользователю {worker.Username} (расчет месяца)",
                                UserId = worker.Id,
                                CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                            };

                            _context.BalanceTransactions.Add(balanceTransaction);
                            totalPaid += amountToDeduct;
                            remainingToPay -= amountToDeduct;
                            usedPaymentType = currentBalance.PaymentType;

                            // Если текущий источник исчерпан, переходим к следующему
                            if (remainingInCurrentSource <= 0)
                            {
                                sourceIndex++;
                                if (sourceIndex < availableSources.Count)
                                {
                                    remainingInCurrentSource = availableSources[sourceIndex].availableAmount;
                                }
                            }
                        }

                        if (remainingToPay > 0)
                        {
                            throw new Exception($"Недостаточно средств на счетах. Осталось к выплате: {remainingToPay}₽");
                        }

                        result.Payments.Add(new SalaryPaymentDetailDto
                        {
                            UserId = worker.Id,
                            Username = worker.Username,
                            Name = worker.Name,
                            Amount = workerBalance,
                            PaymentType = usedPaymentType,
                            Success = true
                        });
                    }
                    catch (Exception ex)
                    {
                        result.Payments.Add(new SalaryPaymentDetailDto
                        {
                            UserId = worker.Id,
                            Username = worker.Username,
                            Name = worker.Name,
                            Amount = workerBalance,
                            Success = false,
                            ErrorMessage = ex.Message
                        });
                    }
                }
            }
            else
            {
                // Старый способ - один счет (для обратной совместимости)
                var balance = await _context.Balances
                    .FirstOrDefaultAsync(b => b.PaymentType == dto.PaymentType.ToString());

                if (balance == null)
                {
                    throw new Exception("Balance not found for the specified payment type");
                }

                // Pay salary to each worker
                foreach (var worker in workers)
                {
                    var workerBalance = worker.Balance ?? 0;
                    if (workerBalance <= 0) continue;

                    try
                    {
                        // Check if balance has enough funds
                        if (balance.Amount < workerBalance)
                        {
                            result.Payments.Add(new SalaryPaymentDetailDto
                            {
                                UserId = worker.Id,
                                Username = worker.Username,
                                Name = worker.Name,
                                Amount = workerBalance,
                                Success = false,
                                ErrorMessage = "Недостаточно средств на балансе"
                            });
                            continue;
                        }

                        // Deduct from balance
                        balance.Amount -= workerBalance;
                        balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

                        // Deduct from user balance
                        worker.Balance = 0;

                        // Create transaction record
                        var balanceTransaction = new BalanceTransaction
                        {
                            BalanceId = balance.Id,
                            PaymentType = dto.PaymentType.ToString(),
                            Amount = -workerBalance, // Negative for expense
                            TransactionType = "SalaryPayment",
                            Description = dto.Description ?? $"Выдача зарплаты пользователю {worker.Username} (расчет месяца)",
                            UserId = worker.Id,
                            CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
                        };

                        _context.BalanceTransactions.Add(balanceTransaction);
                        totalPaid += workerBalance;

                        result.Payments.Add(new SalaryPaymentDetailDto
                        {
                            UserId = worker.Id,
                            Username = worker.Username,
                            Name = worker.Name,
                            Amount = workerBalance,
                            PaymentType = balance.PaymentType,
                            Success = true
                        });
                    }
                    catch (Exception ex)
                    {
                        result.Payments.Add(new SalaryPaymentDetailDto
                        {
                            UserId = worker.Id,
                            Username = worker.Username,
                            Name = worker.Name,
                            Amount = workerBalance,
                            Success = false,
                            ErrorMessage = ex.Message
                        });
                    }
                }
            }

            result.TotalWorkersPaid = result.Payments.Count(p => p.Success);
            result.TotalAmountPaid = totalPaid;

            // Reset all balances if requested
            if (dto.ResetBalancesAfterPayment)
            {
                var allBalances = await _context.Balances.ToListAsync();
                foreach (var bal in allBalances)
                {
                    bal.Amount = 0;
                    bal.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
                }
                result.BalancesReset = true;
            }

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return result;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task ResetAllBalancesAsync()
    {
        var balances = await _context.Balances.ToListAsync();
        foreach (var balance in balances)
        {
            balance.Amount = 0;
            balance.UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
        }

        await _context.SaveChangesAsync();
    }
}
