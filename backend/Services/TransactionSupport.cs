using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace backend.Services;

public static class TransactionSupport
{
    public static string? NormalizeIdempotencyKey(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    public static async Task AcquireIdempotencyLockAsync(
        DatabaseFacade database,
        string idempotencyKey,
        CancellationToken cancellationToken)
    {
        await database.ExecuteSqlAsync(
            $"SELECT pg_advisory_xact_lock(hashtext({idempotencyKey}))",
            cancellationToken);
    }
}
