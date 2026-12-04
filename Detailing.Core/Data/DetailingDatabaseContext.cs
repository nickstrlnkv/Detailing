using Microsoft.EntityFrameworkCore;
using Detailing.Core.Entities;
using Detailing.Core.Enums;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.Extensions.Configuration;
namespace Detailing.Core.Data;

public partial class DetailingDatabaseContext : DbContext
{
    public DetailingDatabaseContext()
    {
    }

    public DetailingDatabaseContext(DbContextOptions<DetailingDatabaseContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Client> Clients { get; set; }

    public virtual DbSet<ClientVehicle> ClientVehicles { get; set; }

    public virtual DbSet<InventoryItem> InventoryItems { get; set; }

    public virtual DbSet<MonthlyInventoryUsage> MonthlyInventoryUsages { get; set; }

    public virtual DbSet<MonthlyStat> MonthlyStats { get; set; }

    public virtual DbSet<Order> Orders { get; set; }

    public virtual DbSet<OrderInventoryUsage> Orderinventoryusages { get; set; }

    public virtual DbSet<OrderService> Orderservices { get; set; }

    public virtual DbSet<OrderWorker> Orderworkers { get; set; }

    public virtual DbSet<Service> Services { get; set; }

    public virtual DbSet<TopService> TopServices { get; set; }

    public virtual DbSet<TopWorker> TopWorkers { get; set; }

    public virtual DbSet<User> Users { get; set; }

    public virtual DbSet<Balance> Balances { get; set; }

    public virtual DbSet<BalanceTransaction> BalanceTransactions { get; set; }

    public virtual DbSet<WorkerRating> WorkerRatings { get; set; }

    public virtual DbSet<Notification> Notifications { get; set; }

    public virtual DbSet<SystemSettings> SystemSettings { get; set; }

    public virtual DbSet<Partner> Partners { get; set; }

    public virtual DbSet<PartnerTransaction> PartnerTransactions { get; set; }

    public virtual DbSet<FundAccount> FundAccounts { get; set; }

    public virtual DbSet<FundTransaction> FundTransactions { get; set; }

    public virtual DbSet<TrainingIncome> TrainingIncomes { get; set; }

    public virtual DbSet<PartnerPersonalExpense> PartnerPersonalExpenses { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        if (!optionsBuilder.IsConfigured)
        {
            string? connectionString = new ConfigurationBuilder()
                .SetBasePath(AppContext.BaseDirectory)
                .AddJsonFile("appsettings.json", optional: false)
                .Build().GetConnectionString("DefaultConnection");

            optionsBuilder.UseNpgsql(connectionString);
        }
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Client>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("clients_pkey");

            entity.ToTable("clients");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CarColor)
                .HasMaxLength(50)
                .HasColumnName("car_color");
            entity.Property(e => e.CarManufacturer)
                .HasMaxLength(100)
                .HasColumnName("car_manufacturer");
            entity.Property(e => e.CarModel)
                .HasMaxLength(100)
                .HasColumnName("car_model");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.PhoneNumber)
                .HasMaxLength(30)
                .HasColumnName("phone_number");
            entity.Property(e => e.VehicleRegistrationPlate)
                .HasMaxLength(20)
                .HasColumnName("vehicle_registration_plate");
            entity.Property(e => e.Source)
                .HasColumnName("source")
                .HasConversion<string>();
        });

        modelBuilder.Entity<ClientVehicle>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("client_vehicles_pkey");

            entity.ToTable("client_vehicles");

            entity.HasIndex(e => e.ClientId, "idx_client_vehicles_client_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ClientId).HasColumnName("client_id");
            entity.Property(e => e.CarManufacturer)
                .HasMaxLength(100)
                .HasColumnName("car_manufacturer");
            entity.Property(e => e.CarModel)
                .HasMaxLength(100)
                .HasColumnName("car_model");
            entity.Property(e => e.CarColor)
                .HasMaxLength(50)
                .HasColumnName("car_color");
            entity.Property(e => e.VehicleRegistrationPlate)
                .HasMaxLength(20)
                .HasColumnName("vehicle_registration_plate");
            entity.Property(e => e.IsPrimary)
                .HasDefaultValue(false)
                .HasColumnName("is_primary");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Client).WithMany(p => p.Vehicles)
                .HasForeignKey(d => d.ClientId)
                .HasConstraintName("client_vehicles_client_id_fkey");
        });

        modelBuilder.Entity<InventoryItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("inventory_items_pkey");

            var unitConverter = new EnumToStringConverter<UnitType>();
            entity.ToTable("inventory_items");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CostPrice)
                .HasPrecision(10, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("cost_price");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.Quantity)
                .HasPrecision(10, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("quantity");
            entity.Property(e => e.Unit)
                .HasMaxLength(50)
                .HasConversion(unitConverter)
                .HasColumnName("unit");
        });

        modelBuilder.Entity<MonthlyInventoryUsage>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("monthly_inventory_usage");

            entity.Property(e => e.InventoryItemId).HasColumnName("inventory_item_id");
            entity.Property(e => e.InventoryItemName)
                .HasMaxLength(150)
                .HasColumnName("inventory_item_name");
            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.TotalUsed).HasColumnName("total_used");
        });

        modelBuilder.Entity<MonthlyStat>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("monthly_stats");

            entity.Property(e => e.Month).HasColumnName("month");
            entity.Property(e => e.TotalCost).HasColumnName("total_cost");
            entity.Property(e => e.TotalOrders).HasColumnName("total_orders");
            entity.Property(e => e.TotalProfit).HasColumnName("total_profit");
            entity.Property(e => e.TotalRevenue).HasColumnName("total_revenue");
            entity.Property(e => e.UniqueClients).HasColumnName("unique_clients");
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("orders_pkey");

            entity.ToTable("orders");

            entity.HasIndex(e => e.ClientId, "idx_orders_client_id");

            entity.HasIndex(e => e.OrderDate, "idx_orders_order_date");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ClientId).HasColumnName("client_id");
            entity.Property(e => e.VehicleId).HasColumnName("vehicle_id");
            entity.Property(e => e.OrderDate)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("order_date");
            entity.Property(e => e.Profit)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("profit");
            entity.Property(e => e.Status)
                .HasMaxLength(50)
                .HasColumnName("status")
                .HasConversion<string>();
            entity.Property(e => e.CompletedAt)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("completed_at");
            entity.Property(e => e.TotalAmount)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("total_amount");
            entity.Property(e => e.TotalCost)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("total_cost");

            entity.HasOne(d => d.Client).WithMany(p => p.Orders)
                .HasForeignKey(d => d.ClientId)
                .HasConstraintName("orders_client_id_fkey");

            entity.HasOne(d => d.Vehicle).WithMany(p => p.Orders)
                .HasForeignKey(d => d.VehicleId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("orders_vehicle_id_fkey");
        });

        modelBuilder.Entity<OrderInventoryUsage>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("orderinventoryusage_pkey");

            entity.ToTable("orderinventoryusage");

            entity.HasIndex(e => e.OrderId, "idx_orderinventoryusage_order_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.InventoryItemId).HasColumnName("inventory_item_id");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.QuantityUsed)
                .HasPrecision(10, 2)
                .HasColumnName("quantity_used");

            entity.HasOne(d => d.InventoryItem).WithMany(p => p.Orderinventoryusages)
                .HasForeignKey(d => d.InventoryItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("orderinventoryusage_inventory_item_id_fkey");

            entity.HasOne(d => d.Order).WithMany(p => p.Orderinventoryusages)
                .HasForeignKey(d => d.OrderId)
                .HasConstraintName("orderinventoryusage_order_id_fkey");
        });

        modelBuilder.Entity<OrderService>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("orderservices_pkey");

            entity.ToTable("orderservices");

            entity.HasIndex(e => e.OrderId, "idx_orderservices_order_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CustomPrice)
                .HasPrecision(10, 2)
                .HasColumnName("custom_price");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.ServiceId).HasColumnName("service_id");
            entity.Property(e => e.ConsumablesPercent)
                .HasPrecision(5, 2)
                .HasDefaultValue(20m)
                .HasColumnName("consumables_percent");
            entity.Property(e => e.ConsumablesCost)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("consumables_cost");
            entity.Property(e => e.IsManualConsumables)
                .HasDefaultValue(false)
                .HasColumnName("is_manual_consumables");
            entity.Property(e => e.AcquiringFeeAmount)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("acquiring_fee_amount");
            entity.Property(e => e.TotalWorkerPercent)
                .HasPrecision(5, 2)
                .HasDefaultValue(35m)
                .HasColumnName("total_worker_percent");
            entity.Property(e => e.WorkerSplitMode)
                .HasMaxLength(20)
                .HasDefaultValue("Equal")
                .HasColumnName("worker_split_mode");
            entity.Property(e => e.P1Percent)
                .HasPrecision(5, 2)
                .HasDefaultValue(30m)
                .HasColumnName("p1_percent");
            entity.Property(e => e.P2Percent)
                .HasPrecision(5, 2)
                .HasDefaultValue(30m)
                .HasColumnName("p2_percent");
            entity.Property(e => e.P3Percent)
                .HasPrecision(5, 2)
                .HasDefaultValue(30m)
                .HasColumnName("p3_percent");
            entity.Property(e => e.ReservePercent)
                .HasPrecision(5, 2)
                .HasDefaultValue(10m)
                .HasColumnName("reserve_percent");
            entity.Property(e => e.P1Amount)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("p1_amount");
            entity.Property(e => e.P2Amount)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("p2_amount");
            entity.Property(e => e.P3Amount)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("p3_amount");
            entity.Property(e => e.ReserveAmount)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("reserve_amount");

            entity.HasOne(d => d.Order).WithMany(p => p.Orderservices)
                .HasForeignKey(d => d.OrderId)
                .HasConstraintName("orderservices_order_id_fkey");

            entity.HasOne(d => d.Service).WithMany(p => p.Orderservices)
                .HasForeignKey(d => d.ServiceId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("orderservices_service_id_fkey");
        });

        modelBuilder.Entity<OrderWorker>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("orderworkers_pkey");

            entity.ToTable("orderworkers");

            entity.HasIndex(e => e.OrderId, "idx_orderworkers_order_id");
            entity.HasIndex(e => e.OrderServiceId, "idx_orderworkers_order_service_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CommissionPercent)
                .HasPrecision(5, 2)
                .HasColumnName("commission_percent");
            entity.Property(e => e.EarnedAmount)
                .HasPrecision(10, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("earned_amount");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.OrderServiceId).HasColumnName("order_service_id");
            entity.Property(e => e.UserId).HasColumnName("user_id");

            entity.HasOne(d => d.Order).WithMany(p => p.Orderworkers)
                .HasForeignKey(d => d.OrderId)
                .HasConstraintName("orderworkers_order_id_fkey");

            entity.HasOne(d => d.OrderService).WithMany(p => p.OrderWorkers)
                .HasForeignKey(d => d.OrderServiceId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("orderworkers_order_service_id_fkey");

            entity.HasOne(d => d.User).WithMany(p => p.Orderworkers)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("orderworkers_user_id_fkey");
        });

        modelBuilder.Entity<Service>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("services_pkey");

            entity.ToTable("services");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BasePrice)
                .HasPrecision(10, 2)
                .HasColumnName("base_price");
            entity.Property(e => e.DefaultWorkerPercent)
                .HasPrecision(5, 2)
                .HasColumnName("default_worker_percent");
            entity.Property(e => e.DefaultConsumablesPercent)
                .HasPrecision(5, 2)
                .HasColumnName("default_consumables_percent");
            entity.Property(e => e.PartnerSplitMode)
                .HasMaxLength(20)
                .HasDefaultValue("Equal30")
                .HasColumnName("partner_split_mode");
            entity.Property(e => e.P1Percent)
                .HasPrecision(5, 2)
                .HasColumnName("p1_percent");
            entity.Property(e => e.P2Percent)
                .HasPrecision(5, 2)
                .HasColumnName("p2_percent");
            entity.Property(e => e.P3Percent)
                .HasPrecision(5, 2)
                .HasColumnName("p3_percent");
            entity.Property(e => e.ReservePercent)
                .HasPrecision(5, 2)
                .HasColumnName("reserve_percent");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
        });

        modelBuilder.Entity<TopService>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("top_services");

            entity.Property(e => e.ServiceId).HasColumnName("service_id");
            entity.Property(e => e.ServiceName)
                .HasMaxLength(150)
                .HasColumnName("service_name");
            entity.Property(e => e.TimesUsed).HasColumnName("times_used");
            entity.Property(e => e.TotalRevenue).HasColumnName("total_revenue");
        });

        modelBuilder.Entity<TopWorker>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("top_workers");

            entity.Property(e => e.OrdersCompleted).HasColumnName("orders_completed");
            entity.Property(e => e.Role)
                .HasMaxLength(50)
                .HasColumnName("role");
            entity.Property(e => e.TotalEarned).HasColumnName("total_earned");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Username)
                .HasMaxLength(100)
                .HasColumnName("username");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("users_pkey");

            entity.ToTable("users");

            entity.HasIndex(e => e.Username, "users_username_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(255)
                .HasColumnName("password_hash");
            entity.Property(e => e.Role)
                .HasMaxLength(50)
                .HasColumnName("role")
                .HasConversion<string>();
            entity.Property(e => e.CommissionPercent)
                .HasPrecision(5, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("commission_percent");
            entity.Property(e => e.Balance)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("balance");
            entity.Property(e => e.Username)
                .HasMaxLength(100)
                .HasColumnName("username");
            entity.Property(e => e.Name)
                .HasMaxLength(100)
                .HasColumnName("name");
        });

        modelBuilder.Entity<Balance>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("balance_pkey");

            entity.ToTable("balance");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.PaymentType)
                .HasMaxLength(50)
                .HasColumnName("payment_type")
                .HasConversion<string>();
            entity.Property(e => e.Amount)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0")
                .HasColumnName("amount");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<BalanceTransaction>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("balance_transaction_pkey");

            entity.ToTable("balance_transaction");

            entity.HasIndex(e => e.BalanceId, "idx_balance_transaction_balance_id");
            entity.HasIndex(e => e.UserId, "idx_balance_transaction_user_id");
            entity.HasIndex(e => e.OrderId, "idx_balance_transaction_order_id");
            entity.HasIndex(e => e.CreatedAt, "idx_balance_transaction_created_at");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.BalanceId).HasColumnName("balance_id");
            entity.Property(e => e.PaymentType)
                .HasMaxLength(50)
                .HasColumnName("payment_type")
                .HasConversion<string>();
            entity.Property(e => e.Amount)
                .HasPrecision(12, 2)
                .HasColumnName("amount");
            entity.Property(e => e.TransactionType)
                .HasMaxLength(50)
                .HasColumnName("transaction_type");
            entity.Property(e => e.Description)
                .HasColumnName("description");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("now()")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Balance).WithMany(p => p.BalanceTransactions)
                .HasForeignKey(d => d.BalanceId)
                .HasConstraintName("balance_transaction_balance_id_fkey");

            entity.HasOne(d => d.User).WithMany(p => p.BalanceTransactions)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("balance_transaction_user_id_fkey");

            entity.HasOne(d => d.Order).WithMany(p => p.BalanceTransactions)
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("balance_transaction_order_id_fkey");
        });

        modelBuilder.Entity<WorkerRating>(entity =>
        {
            entity.ToTable("worker_ratings");

            entity.HasKey(e => e.Id).HasName("worker_ratings_pkey");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.WorkerId).HasColumnName("worker_id");
            entity.Property(e => e.Rating).HasColumnName("rating");
            entity.Property(e => e.Comment).HasColumnName("comment");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Order).WithMany()
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_worker_ratings_order");

            entity.HasOne(d => d.Worker).WithMany()
                .HasForeignKey(d => d.WorkerId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_worker_ratings_worker");
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.ToTable("notifications");

            entity.HasKey(e => e.Id).HasName("notifications_pkey");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.Title)
                .HasMaxLength(255)
                .HasColumnName("title");
            entity.Property(e => e.Message)
                .HasColumnName("message");
            entity.Property(e => e.IsRead)
                .HasDefaultValue(false)
                .HasColumnName("is_read");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("created_at");

            entity.HasOne(d => d.User).WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_notifications_user");

            entity.HasOne(d => d.Order).WithMany()
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_notifications_order");
        });

        modelBuilder.Entity<SystemSettings>(entity =>
        {
            entity.ToTable("system_settings");
            entity.HasKey(e => e.Id).HasName("system_settings_pkey");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.DefaultConsumablesPercent)
                .HasPrecision(5, 2)
                .HasDefaultValue(20m)
                .HasColumnName("default_consumables_percent");
            entity.Property(e => e.DefaultWorkerPercent)
                .HasPrecision(5, 2)
                .HasDefaultValue(35m)
                .HasColumnName("default_worker_percent");
            entity.Property(e => e.DefaultReservePercent)
                .HasPrecision(5, 2)
                .HasDefaultValue(10m)
                .HasColumnName("default_reserve_percent");
            entity.Property(e => e.IsActivated)
                .HasDefaultValue(false)
                .HasColumnName("is_activated");
            entity.Property(e => e.IsPartnersConfigured)
                .HasDefaultValue(false)
                .HasColumnName("is_partners_configured");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<Partner>(entity =>
        {
            entity.ToTable("partners");
            entity.HasKey(e => e.Id).HasName("partners_pkey");

            entity.HasIndex(e => e.UserId, "idx_partners_user_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.DisplayName)
                .HasMaxLength(100)
                .HasColumnName("display_name");
            entity.Property(e => e.DefaultSharePercent)
                .HasPrecision(5, 2)
                .HasDefaultValue(30m)
                .HasColumnName("default_share_percent");
            entity.Property(e => e.Balance)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("balance");
            entity.Property(e => e.PersonalDebtBalance)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("personal_debt_balance");
            entity.Property(e => e.SortOrder)
                .HasDefaultValue(1)
                .HasColumnName("sort_order");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("created_at");

            entity.HasOne(d => d.User).WithMany()
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_partners_user");
        });

        modelBuilder.Entity<PartnerTransaction>(entity =>
        {
            entity.ToTable("partner_transactions");
            entity.HasKey(e => e.Id).HasName("partner_transactions_pkey");

            entity.HasIndex(e => e.PartnerId, "idx_partner_transactions_partner_id");
            entity.HasIndex(e => e.OrderId, "idx_partner_transactions_order_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.PartnerId).HasColumnName("partner_id");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.OrderServiceId).HasColumnName("order_service_id");
            entity.Property(e => e.Amount)
                .HasPrecision(12, 2)
                .HasColumnName("amount");
            entity.Property(e => e.TransactionType)
                .HasMaxLength(50)
                .HasColumnName("transaction_type");
            entity.Property(e => e.PaymentType)
                .HasMaxLength(50)
                .HasColumnName("payment_type");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Partner).WithMany(p => p.PartnerTransactions)
                .HasForeignKey(d => d.PartnerId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_partner_transactions_partner");

            entity.HasOne(d => d.Order).WithMany()
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_partner_transactions_order");

            entity.HasOne(d => d.OrderService).WithMany()
                .HasForeignKey(d => d.OrderServiceId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_partner_transactions_order_service");
        });

        modelBuilder.Entity<FundAccount>(entity =>
        {
            entity.ToTable("fund_accounts");
            entity.HasKey(e => e.Id).HasName("fund_accounts_pkey");

            entity.HasIndex(e => e.Code, "fund_accounts_code_key").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Code)
                .HasMaxLength(50)
                .HasColumnName("code");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.Balance)
                .HasPrecision(12, 2)
                .HasDefaultValue(0m)
                .HasColumnName("balance");
            entity.Property(e => e.UpdatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<FundTransaction>(entity =>
        {
            entity.ToTable("fund_transactions");
            entity.HasKey(e => e.Id).HasName("fund_transactions_pkey");

            entity.HasIndex(e => e.FundId, "idx_fund_transactions_fund_id");
            entity.HasIndex(e => e.OrderId, "idx_fund_transactions_order_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.FundId).HasColumnName("fund_id");
            entity.Property(e => e.Amount)
                .HasPrecision(12, 2)
                .HasColumnName("amount");
            entity.Property(e => e.TransactionType)
                .HasMaxLength(50)
                .HasColumnName("transaction_type");
            entity.Property(e => e.Category)
                .HasMaxLength(50)
                .HasColumnName("category");
            entity.Property(e => e.PaymentType)
                .HasMaxLength(50)
                .HasColumnName("payment_type");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Fund).WithMany(p => p.Transactions)
                .HasForeignKey(d => d.FundId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_fund_transactions_fund");

            entity.HasOne(d => d.Order).WithMany()
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_fund_transactions_order");
        });

        modelBuilder.Entity<TrainingIncome>(entity =>
        {
            entity.ToTable("training_incomes");
            entity.HasKey(e => e.Id).HasName("training_incomes_pkey");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Amount)
                .HasPrecision(12, 2)
                .HasColumnName("amount");
            entity.Property(e => e.PaymentType)
                .HasMaxLength(50)
                .HasDefaultValue("SettlementAccount")
                .HasColumnName("payment_type");
            entity.Property(e => e.TargetCategory)
                .HasMaxLength(50)
                .HasColumnName("target_category");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.TrainingDate)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("training_date");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("created_at");
        });

        modelBuilder.Entity<PartnerPersonalExpense>(entity =>
        {
            entity.ToTable("partner_personal_expenses");
            entity.HasKey(e => e.Id).HasName("partner_personal_expenses_pkey");

            entity.HasIndex(e => e.PartnerId, "idx_partner_personal_expenses_partner_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.PartnerId).HasColumnName("partner_id");
            entity.Property(e => e.Amount)
                .HasPrecision(12, 2)
                .HasColumnName("amount");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.ExpenseDate)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("expense_date");
            entity.Property(e => e.IsReimbursed)
                .HasDefaultValue(false)
                .HasColumnName("is_reimbursed");
            entity.Property(e => e.ReimbursedAt)
                .HasColumnType("timestamp without time zone")
                .HasColumnName("reimbursed_at");
            entity.Property(e => e.ReimbursedPaymentType)
                .HasMaxLength(50)
                .HasColumnName("reimbursed_payment_type");
            entity.Property(e => e.CreatedAt)
                .HasColumnType("timestamp without time zone")
                .HasDefaultValueSql("NOW()")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Partner).WithMany(p => p.PersonalExpenses)
                .HasForeignKey(d => d.PartnerId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("fk_partner_personal_expenses_partner");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
