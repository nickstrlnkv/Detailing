using Detailing.Core.Data;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

internal static class TransactionHelper
{
    public static DateTime UtcNowUnspecified() =>
        DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);

    public static async Task<T> ExecuteInTransactionAsync<T>(
        DetailingDatabaseContext context,
        Func<Task<T>> action)
    {
        if (!context.Database.IsRelational())
        {
            return await action();
        }

        await using var transaction = await context.Database.BeginTransactionAsync();
        try
        {
            var result = await action();
            await transaction.CommitAsync();
            return result;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
}
