using Detailing.Core.Data;
using Detailing.Core.DTOs.Training;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Detailing.Core.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Detailing.Api.Tests;

public class BugFixRegressionTests
{
    private static DetailingDatabaseContext CreateContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<DetailingDatabaseContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new DetailingDatabaseContext(options);
    }

    [Fact]
    public async Task TrainingService_DeleteAsync_DoesNotCreateExpenseBalanceTransaction()
    {
        await using var context = CreateContext(nameof(TrainingService_DeleteAsync_DoesNotCreateExpenseBalanceTransaction));

        context.Balances.Add(new Balance
        {
            PaymentType = PaymentType.SettlementAccount.ToString(),
            Amount = 0m,
            AcquiringFeePercent = 0m
        });
        context.FundAccounts.Add(new FundAccount
        {
            Code = "ConsumablesAndRent",
            Name = "Фонд расходников и аренды",
            Balance = 0m
        });
        await context.SaveChangesAsync();

        var service = new TrainingService(context);
        var created = await service.CreateAsync(new CreateTrainingIncomeDto
        {
            Amount = 5000m,
            PaymentType = PaymentType.SettlementAccount,
            TargetCategory = "Rent",
            Description = "Обучение тестовое"
        });

        Assert.Equal(5000m, (await context.Balances.FirstAsync()).Amount);
        Assert.Equal(5000m, (await context.FundAccounts.FirstAsync()).Balance);

        var deleted = await service.DeleteAsync(created.Id);
        Assert.True(deleted);

        Assert.Equal(0m, (await context.Balances.FirstAsync()).Amount);
        Assert.Equal(0m, (await context.FundAccounts.FirstAsync()).Balance);

        var txs = await context.BalanceTransactions.ToListAsync();
        Assert.DoesNotContain(txs, t => t.TransactionType == "Expense");
        Assert.Equal(0m, txs.Where(t => t.TransactionType == "TrainingIncome").Sum(t => t.Amount));
    }

    [Fact]
    public async Task UserService_GetProfileStatsAsync_GroupsMultiServiceOrder()
    {
        await using var context = CreateContext(nameof(UserService_GetProfileStatsAsync_GroupsMultiServiceOrder));

        var worker = new User
        {
            Username = "worker1",
            Name = "Мастер",
            PasswordHash = "hash",
            Role = UserRole.Worker
        };
        var client = new Client { Name = "Иван", PhoneNumber = "+79000000000" };
        var svc1 = new Service { Name = "Полировка", BasePrice = 10000m };
        var svc2 = new Service { Name = "Тонировка", BasePrice = 5000m };
        context.Users.Add(worker);
        context.Clients.Add(client);
        context.Services.AddRange(svc1, svc2);
        await context.SaveChangesAsync();

        var order = new Order
        {
            ClientId = client.Id,
            Status = OrderStatus.Done,
            PaymentType = PaymentType.Cash.ToString(),
            TotalAmount = 15000m,
            OrderDate = DateTime.UtcNow
        };
        context.Orders.Add(order);
        await context.SaveChangesAsync();

        var os1 = new Detailing.Core.Entities.OrderService { OrderId = order.Id, ServiceId = svc1.Id, CustomPrice = 10000m };
        var os2 = new Detailing.Core.Entities.OrderService { OrderId = order.Id, ServiceId = svc2.Id, CustomPrice = 5000m };
        context.Orderservices.AddRange(os1, os2);
        await context.SaveChangesAsync();

        context.Orderworkers.AddRange(
            new OrderWorker { OrderId = order.Id, OrderServiceId = os1.Id, UserId = worker.Id, EarnedAmount = 1400m },
            new OrderWorker { OrderId = order.Id, OrderServiceId = os2.Id, UserId = worker.Id, EarnedAmount = 1100m }
        );
        await context.SaveChangesAsync();

        var userService = new UserService(context);
        var stats = await userService.GetProfileStatsAsync(worker.Id);

        Assert.NotNull(stats);
        Assert.Equal(1, stats!.TotalOrders);
        Assert.Equal(2500m, stats.TotalEarned);
        Assert.Single(stats.Orders);
        Assert.Equal(2500m, stats.Orders[0].EarnedAmount);
        Assert.Equal(2, stats.Orders[0].Services.Count);
    }
}
