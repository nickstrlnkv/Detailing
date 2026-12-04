using Detailing.Core.Data;
using Detailing.Core.DTOs.Notification;
using Detailing.Core.DTOs.Order;
using Detailing.Core.DTOs.Partner;
using Detailing.Core.DTOs.Training;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Detailing.Core.Interfaces;
using Detailing.Core.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Detailing.Api.Tests;

public class FinancialModelV2Tests
{
    private static DetailingDatabaseContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<DetailingDatabaseContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        var ctx = new DetailingDatabaseContext(options);
        SeedBaseData(ctx);
        return ctx;
    }

    private static void SeedBaseData(DetailingDatabaseContext ctx)
    {
        ctx.SystemSettings.Add(new SystemSettings
        {
            DefaultConsumablesPercent = 20m,
            DefaultWorkerPercent = 35m,
            DefaultReservePercent = 10m,
            IsPartnersConfigured = false
        });

        ctx.Balances.AddRange(
            new Balance { PaymentType = PaymentType.Cash.ToString(), Amount = 0m, AcquiringFeePercent = 0m },
            new Balance { PaymentType = PaymentType.Card.ToString(), Amount = 0m, AcquiringFeePercent = 2.5m },
            new Balance { PaymentType = PaymentType.BankTerminal.ToString(), Amount = 0m, AcquiringFeePercent = 0m },
            new Balance { PaymentType = PaymentType.SettlementAccount.ToString(), Amount = 0m, AcquiringFeePercent = 0m }
        );

        ctx.FundAccounts.AddRange(
            new FundAccount { Code = "Reserve", Name = "Кубышка", Balance = 0m },
            new FundAccount { Code = "ConsumablesAndRent", Name = "Фонд расходников", Balance = 0m }
        );

        ctx.Partners.AddRange(
            new Partner { DisplayName = "Миша", DefaultSharePercent = 30m, SortOrder = 1, IsActive = true },
            new Partner { DisplayName = "Никита", DefaultSharePercent = 30m, SortOrder = 2, IsActive = true },
            new Partner { DisplayName = "Партнёр 3", DefaultSharePercent = 30m, SortOrder = 3, IsActive = true }
        );

        ctx.Clients.Add(new Client { Id = 1, Name = "Тест Клиент", PhoneNumber = "+79990001122" });

        ctx.Services.AddRange(
            new Service { Id = 1, Name = "Полировка", BasePrice = 100000m, DefaultWorkerPercent = 50m, PartnerSplitMode = "Equal30" },
            new Service { Id = 2, Name = "Тонировка", BasePrice = 10000m, DefaultWorkerPercent = 35m, PartnerSplitMode = "Custom", P1Percent = 40m, P2Percent = 25m, P3Percent = 25m, ReservePercent = 10m }
        );

        ctx.Users.AddRange(
            new User { Id = 10, Username = "danil", Name = "Данил", PasswordHash = "hash", Role = UserRole.Worker, CommissionPercent = 35m, Balance = 0m },
            new User { Id = 11, Username = "alex", Name = "Алекс", PasswordHash = "hash", Role = UserRole.Worker, CommissionPercent = 35m, Balance = 0m }
        );

        ctx.SaveChanges();
    }

    private sealed class NoOpNotificationService : INotificationService
    {
        public Task<IEnumerable<NotificationDto>> GetUserNotificationsAsync(int userId) =>
            Task.FromResult<IEnumerable<NotificationDto>>(new List<NotificationDto>());
        public Task<int> GetUnreadCountAsync(int userId) => Task.FromResult(0);
        public Task<NotificationDto> CreateAsync(CreateNotificationDto dto) => Task.FromResult(new NotificationDto());
        public Task<bool> MarkAsReadAsync(int notificationId) => Task.FromResult(true);
        public Task<bool> MarkMultipleAsReadAsync(List<int> notificationIds) => Task.FromResult(true);
        public Task<bool> DeleteAsync(int notificationId) => Task.FromResult(true);
    }

    [Fact]
    public async Task AudioExample_100kOrder_SplitsExactly_20kMaterials_40kWorker_4kReserve_12kEachPartner()
    {
        using var ctx = CreateContext();
        var orderService = new Detailing.Core.Services.OrderService(ctx, new NoOpNotificationService());

        var created = await orderService.CreateAsync(new CreateOrderDto
        {
            ClientId = 1,
            Services = new List<OrderServiceDto>
            {
                new()
                {
                    ServiceId = 1,
                    CustomPrice = 100000m,
                    ConsumablesPercent = 20m,
                    TotalWorkerPercent = 50m,
                    WorkerSplitMode = "Equal",
                    Workers = new List<OrderServiceWorkerDto>
                    {
                        new() { UserId = 10, PaymentType = "Percent" }
                    },
                    P1Percent = 30m,
                    P2Percent = 30m,
                    P3Percent = 30m,
                    ReservePercent = 10m
                }
            }
        });

        await orderService.AddInventoryUsageAsync(created.Id, new AddInventoryToOrderDto
        {
            PaymentType = PaymentType.Cash.ToString(),
            ChangeStatusToDone = true
        });

        var completed = await orderService.GetByIdAsync(created.Id);
        Assert.NotNull(completed);
        Assert.Equal(100000m, completed!.TotalAmount);
        Assert.Equal(20000m, completed.ConsumablesTotal);
        Assert.Equal(40000m, completed.WorkerSalary);
        Assert.Equal(4000m, completed.ReserveTotal);
        Assert.Equal(12000m, completed.Partner1Total);
        Assert.Equal(12000m, completed.Partner2Total);
        Assert.Equal(12000m, completed.Partner3Total);

        var partners = await ctx.Partners.OrderBy(p => p.SortOrder).ToListAsync();
        Assert.All(partners, p => Assert.Equal(12000m, p.Balance));

        var reserve = await ctx.FundAccounts.FirstAsync(f => f.Code == "Reserve");
        var consumables = await ctx.FundAccounts.FirstAsync(f => f.Code == "ConsumablesAndRent");
        Assert.Equal(4000m, reserve.Balance);
        Assert.Equal(20000m, consumables.Balance);

        var cash = await ctx.Balances.FirstAsync(b => b.PaymentType == "Cash");
        Assert.Equal(100000m, cash.Amount);
    }

    [Fact]
    public async Task MultiWorkerSplit_EqualAndManual20_15_Plus40_25_25_AndEditReversal_WorksAccurately()
    {
        using var ctx = CreateContext();
        var orderService = new Detailing.Core.Services.OrderService(ctx, new NoOpNotificationService());

        // Заказ с услугой "Тонировка" на 10 000₽:
        // Расходники вручную = 2000₽ -> База = 8000₽
        // Два мастера вручную: 20% (1600₽) + 15% (1200₽) = 2800₽
        // Остаток прибыли = 5200₽ -> 40% (2080₽), 25% (1300₽), 25% (1300₽), Кубышка 10% (520₽)
        var created = await orderService.CreateAsync(new CreateOrderDto
        {
            ClientId = 1,
            Services = new List<OrderServiceDto>
            {
                new()
                {
                    ServiceId = 2,
                    CustomPrice = 10000m,
                    IsManualConsumables = true,
                    ConsumablesCost = 2000m,
                    WorkerSplitMode = "Manual",
                    Workers = new List<OrderServiceWorkerDto>
                    {
                        new() { UserId = 10, PaymentType = "Percent", CommissionPercent = 20m },
                        new() { UserId = 11, PaymentType = "Percent", CommissionPercent = 15m }
                    },
                    P1Percent = 40m,
                    P2Percent = 25m,
                    P3Percent = 25m,
                    ReservePercent = 10m
                }
            }
        });

        await orderService.AddInventoryUsageAsync(created.Id, new AddInventoryToOrderDto
        {
            PaymentType = PaymentType.Cash.ToString(),
            ChangeStatusToDone = true
        });

        var done = await orderService.GetByIdAsync(created.Id);
        Assert.NotNull(done);
        Assert.Equal(2800m, done!.WorkerSalary);
        Assert.Equal(2080m, done.Partner1Total);
        Assert.Equal(1300m, done.Partner2Total);
        Assert.Equal(1300m, done.Partner3Total);
        Assert.Equal(520m, done.ReserveTotal);

        // Теперь редактируем закрытый заказ: переводим мастеров в режим "Поровну" из 50% (по 25% = 2000₽ каждому -> 4000₽)
        // Остаток = 4000₽ -> 40/25/25/10 = 1600 / 1000 / 1000 / 400
        await orderService.UpdateDetailsAsync(created.Id, new UpdateOrderDetailsDto
        {
            PaymentType = PaymentType.Cash.ToString(),
            Services = new List<OrderServiceDto>
            {
                new()
                {
                    ServiceId = 2,
                    CustomPrice = 10000m,
                    IsManualConsumables = true,
                    ConsumablesCost = 2000m,
                    TotalWorkerPercent = 50m,
                    WorkerSplitMode = "Equal",
                    Workers = new List<OrderServiceWorkerDto>
                    {
                        new() { UserId = 10, PaymentType = "Percent" },
                        new() { UserId = 11, PaymentType = "Percent" }
                    },
                    P1Percent = 40m,
                    P2Percent = 25m,
                    P3Percent = 25m,
                    ReservePercent = 10m
                }
            }
        });

        var danil = await ctx.Users.FindAsync(10);
        var alex = await ctx.Users.FindAsync(11);
        Assert.Equal(2000m, danil!.Balance);
        Assert.Equal(2000m, alex!.Balance);

        var partners = await ctx.Partners.OrderBy(p => p.SortOrder).ToListAsync();
        Assert.Equal(1600m, partners[0].Balance);
        Assert.Equal(1000m, partners[1].Balance);
        Assert.Equal(1000m, partners[2].Balance);

        var reserve = await ctx.FundAccounts.FirstAsync(f => f.Code == "Reserve");
        Assert.Equal(400m, reserve.Balance);
    }

    [Fact]
    public async Task InitialPartnerSetup_CreatesOwnerUsers_AndUpdatesFlag()
    {
        using var ctx = CreateContext();
        var partnerService = new PartnerService(ctx);

        var result = await partnerService.CompleteInitialSetupAsync(new InitialPartnerSetupDto
        {
            Partners = new List<InitialPartnerItemDto>
            {
                new() { SortOrder = 1, DisplayName = "Миша", Username = "misha", Password = "secret1", DefaultSharePercent = 30m },
                new() { SortOrder = 2, DisplayName = "Никита", Username = "nikita", Password = "secret2", DefaultSharePercent = 30m },
                new() { SortOrder = 3, DisplayName = "Вася", Username = "vasya", Password = "secret3", DefaultSharePercent = 30m }
            }
        });

        Assert.True(result.IsConfigured);
        Assert.Equal(3, result.Partners.Count);
        Assert.All(result.Partners, p => Assert.NotNull(p.UserId));

        var ownerUsers = await ctx.Users.Where(u => u.Role == UserRole.Owner).ToListAsync();
        Assert.Equal(3, ownerUsers.Count);
    }

    [Fact]
    public async Task TrainingIncome_CreditsSettlementAndFund_ButDoesNotAffectOrderRevenue()
    {
        using var ctx = CreateContext();
        var trainingService = new TrainingService(ctx);
        var reportService = new ReportService(ctx);

        await trainingService.CreateAsync(new CreateTrainingIncomeDto
        {
            Amount = 30000m,
            PaymentType = PaymentType.SettlementAccount,
            TargetCategory = "Rent",
            Description = "Обучение ученика"
        });

        var settlement = await ctx.Balances.FirstAsync(b => b.PaymentType == "SettlementAccount");
        var fund = await ctx.FundAccounts.FirstAsync(f => f.Code == "ConsumablesAndRent");
        Assert.Equal(30000m, settlement.Amount);
        Assert.Equal(30000m, fund.Balance);

        var report = await reportService.GetRevenueReportAsync(DateTime.UtcNow.AddDays(-1), DateTime.UtcNow.AddDays(1));
        Assert.Equal(0m, report.TotalRevenue);
        Assert.Equal(0m, report.TotalProfit);
    }

    [Fact]
    public async Task PartnerPersonalExpense_AndReimbursement_DeductsFromConsumablesFundAndCash()
    {
        using var ctx = CreateContext();
        var partnerService = new PartnerService(ctx);

        // Пополним фонд расходников и наличные
        var fund = await ctx.FundAccounts.FirstAsync(f => f.Code == "ConsumablesAndRent");
        fund.Balance = 15000m;
        var cash = await ctx.Balances.FirstAsync(b => b.PaymentType == "Cash");
        cash.Amount = 15000m;
        await ctx.SaveChangesAsync();

        var partner1 = await ctx.Partners.FirstAsync(p => p.SortOrder == 1);
        var expense = await partnerService.AddPersonalExpenseAsync(new CreatePartnerPersonalExpenseDto
        {
            PartnerId = partner1.Id,
            Amount = 5000m,
            Description = "Полировальные круги"
        });

        Assert.False(expense.IsReimbursed);
        Assert.Equal(5000m, partner1.PersonalDebtBalance);

        var reimbursed = await partnerService.ReimbursePersonalExpenseAsync(expense.Id, new ReimbursePersonalExpenseDto
        {
            PaymentType = PaymentType.Cash
        });

        Assert.True(reimbursed.IsReimbursed);
        Assert.Equal(0m, partner1.PersonalDebtBalance);
        Assert.Equal(10000m, fund.Balance);
        Assert.Equal(10000m, cash.Amount);
    }
}
