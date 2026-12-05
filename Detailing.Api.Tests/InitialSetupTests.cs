using Detailing.Api.Controllers;
using Detailing.Core.Data;
using Detailing.Core.DTOs.Auth;
using Detailing.Core.DTOs.Partner;
using Detailing.Core.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Detailing.Api.Tests;

public class InitialSetupTests
{
    private const string DefaultKey = "3C90L5H6MSC969NO72HRCR5T2DDMOI";

    private static DetailingDatabaseContext CreateContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<DetailingDatabaseContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        return new DetailingDatabaseContext(options);
    }

    private static IConfiguration CreateConfiguration()
    {
        return new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "SuperSecretTestKeyForDetailingJwtTokenGeneration12345!",
                ["Jwt:Issuer"] = "DetailingApiTest",
                ["Jwt:Audience"] = "DetailingClientTest",
                ["Jwt:ExpiresInMinutes"] = "60",
                ["ACTIVATION_KEY"] = DefaultKey
            })
            .Build();
    }

    private static SetupController CreateController(
        DetailingDatabaseContext context,
        IConfiguration config,
        ActivationService activationService)
    {
        return new SetupController(
            context,
            new PartnerService(context),
            new SystemSettingsService(context),
            activationService,
            config);
    }

    private static CompleteInitialAppSetupDto BuildValidSetupDto(string key) => new()
    {
        ActivationKey = key,
        DefaultConsumablesPercent = 18m,
        DefaultWorkerPercent = 32m,
        DefaultReservePercent = 10m,
        Partners = new List<InitialPartnerItemDto>
        {
            new() { SortOrder = 1, DisplayName = "Партнёр 1", Username = "p1", Password = "secret1", DefaultSharePercent = 30m },
            new() { SortOrder = 2, DisplayName = "Партнёр 2", Username = "p2", Password = "secret2", DefaultSharePercent = 30m },
            new() { SortOrder = 3, DisplayName = "Партнёр 3", Username = "p3", Password = "secret3", DefaultSharePercent = 30m }
        }
    };

    [Fact]
    public void ActivationService_ValidateKey_ChecksKeyStrictly()
    {
        var previousEnv = Environment.GetEnvironmentVariable("ACTIVATION_KEY");
        try
        {
            Environment.SetEnvironmentVariable("ACTIVATION_KEY", "");
            var activation = new ActivationService(NullLogger<ActivationService>.Instance);

            Assert.True(activation.ValidateKey(DefaultKey));
            Assert.False(activation.ValidateKey("INVALID-KEY"));
            Assert.False(activation.ValidateKey(""));
            Assert.False(activation.ValidateKey(null));
        }
        finally
        {
            Environment.SetEnvironmentVariable("ACTIVATION_KEY", previousEnv);
        }
    }

    [Fact]
    public async Task SetupController_StatusAndComplete_WorkEndToEnd()
    {
        var activationFile = Path.Combine(Directory.GetCurrentDirectory(), ".activation");
        var hadActivationFile = File.Exists(activationFile);
        var backupContent = hadActivationFile ? File.ReadAllText(activationFile) : null;
        if (hadActivationFile)
        {
            File.Delete(activationFile);
        }

        try
        {
            await using var context = CreateContext(nameof(SetupController_StatusAndComplete_WorkEndToEnd));
            var config = CreateConfiguration();
            var activation = new ActivationService(NullLogger<ActivationService>.Instance);
            var controller = CreateController(context, config, activation);

            var initialResult = await controller.GetStatus();
            var initialOk = Assert.IsType<OkObjectResult>(initialResult.Result);
            var initialStatus = Assert.IsType<AppSetupStatusDto>(initialOk.Value);
            Assert.False(initialStatus.IsActivated);
            Assert.False(initialStatus.IsPartnersConfigured);

            var badKeyResult = await controller.Complete(BuildValidSetupDto("WRONG-KEY"));
            Assert.IsType<BadRequestObjectResult>(badKeyResult.Result);

            var completeResult = await controller.Complete(BuildValidSetupDto(DefaultKey));
            if (completeResult.Result is BadRequestObjectResult bad)
            {
                Assert.Fail($"Unexpected BadRequest: {System.Text.Json.JsonSerializer.Serialize(bad.Value)}");
            }
            var completeOk = Assert.IsType<OkObjectResult>(completeResult.Result);
            var auth = Assert.IsType<AuthResponseDto>(completeOk.Value);
            Assert.Equal("p1", auth.Username);
            Assert.Equal("Owner", auth.Role);
            Assert.False(string.IsNullOrWhiteSpace(auth.Token));

            var afterResult = await controller.GetStatus();
            var afterOk = Assert.IsType<OkObjectResult>(afterResult.Result);
            var afterStatus = Assert.IsType<AppSetupStatusDto>(afterOk.Value);
            Assert.True(afterStatus.IsActivated);
            Assert.True(afterStatus.IsPartnersConfigured);
            Assert.Equal(3, afterStatus.Partners.Count);
            Assert.Equal(18m, afterStatus.DefaultConsumablesPercent);

            var repeatResult = await controller.Complete(BuildValidSetupDto(DefaultKey));
            Assert.IsType<BadRequestObjectResult>(repeatResult.Result);
        }
        finally
        {
            if (hadActivationFile && backupContent != null)
            {
                File.WriteAllText(activationFile, backupContent);
            }
            else if (File.Exists(activationFile))
            {
                File.Delete(activationFile);
            }
        }
    }
}
