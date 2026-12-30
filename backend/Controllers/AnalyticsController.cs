using backend.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AnalyticsController : ControllerBase
{
    private readonly AppDbContext _context;

    public AnalyticsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("progress")]
    public async Task<IActionResult> GetProgress(
        [FromQuery] string period = "daily",
        CancellationToken cancellationToken = default)
    {
        var normalized = (period ?? "daily").Trim().ToLowerInvariant();
        if (normalized is not ("daily" or "weekly" or "monthly"))
            return BadRequest("Period must be daily, weekly, or monthly.");

        var now = DateTime.UtcNow;
        var today = now.Date;

        var sales = await _context.Sales
            .AsNoTracking()
            .Include(s => s.Items)
            .ToListAsync(cancellationToken);

        var purchases = await _context.Purchases
            .AsNoTracking()
            .Include(p => p.Items)
            .ToListAsync(cancellationToken);

        var collections = await _context.Collections
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var products = await _context.Products
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var customers = await _context.Customers
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var buckets = BuildBuckets(normalized, today);

        var series = buckets.Select(bucket =>
        {
            var bucketSales = sales
                .Where(s => s.SaleDate >= bucket.Start && s.SaleDate < bucket.End)
                .Sum(s => s.GrandTotal > 0 ? s.GrandTotal : s.TotalAmount ?? 0m);

            var bucketPurchases = purchases
                .Where(p => p.PurchaseDate >= bucket.Start && p.PurchaseDate < bucket.End)
                .Sum(p => p.GrandTotal > 0 ? p.GrandTotal : p.TotalAmount ?? 0m);

            var bucketCollections = collections
                .Where(c => c.CollectionDate >= bucket.Start && c.CollectionDate < bucket.End)
                .Sum(c => c.Amount);

            var cashSales = sales
                .Where(s => s.SaleDate >= bucket.Start && s.SaleDate < bucket.End && s.PaymentType == "Cash")
                .Sum(s => s.GrandTotal > 0 ? s.GrandTotal : s.TotalAmount ?? 0m);

            var creditSales = sales
                .Where(s => s.SaleDate >= bucket.Start && s.SaleDate < bucket.End && s.PaymentType == "Credit")
                .Sum(s => s.GrandTotal > 0 ? s.GrandTotal : s.TotalAmount ?? 0m);

            return new
            {
                label = bucket.Label,
                sales = bucketSales,
                purchases = bucketPurchases,
                collections = bucketCollections,
                cashSales,
                creditSales
            };
        }).ToList();

        var currentPeriodStart = buckets.Last().Start;
        var currentPeriodEnd = buckets.Last().End;
        var previousPeriodStart = buckets.Count >= 2 ? buckets[^2].Start : currentPeriodStart;
        var previousPeriodEnd = currentPeriodStart;

        decimal SumSales(DateTime start, DateTime end) => sales
            .Where(s => s.SaleDate >= start && s.SaleDate < end)
            .Sum(s => s.GrandTotal > 0 ? s.GrandTotal : s.TotalAmount ?? 0m);

        decimal SumPurchases(DateTime start, DateTime end) => purchases
            .Where(p => p.PurchaseDate >= start && p.PurchaseDate < end)
            .Sum(p => p.GrandTotal > 0 ? p.GrandTotal : p.TotalAmount ?? 0m);

        decimal SumCollections(DateTime start, DateTime end) => collections
            .Where(c => c.CollectionDate >= start && c.CollectionDate < end)
            .Sum(c => c.Amount);

        decimal? GrowthPct(decimal current, decimal previous)
        {
            if (previous == 0m) return current > 0m ? 100m : 0m;
            return Math.Round((current - previous) / previous * 100m, 1);
        }

        var currentSales = SumSales(currentPeriodStart, currentPeriodEnd);
        var prevSales = SumSales(previousPeriodStart, previousPeriodEnd);
        var currentPurchases = SumPurchases(currentPeriodStart, currentPeriodEnd);
        var prevPurchases = SumPurchases(previousPeriodStart, previousPeriodEnd);
        var currentCollections = SumCollections(currentPeriodStart, currentPeriodEnd);
        var prevCollections = SumCollections(previousPeriodStart, previousPeriodEnd);

        var totalSales = sales.Sum(s => s.GrandTotal > 0 ? s.GrandTotal : s.TotalAmount ?? 0m);
        var totalPurchases = purchases.Sum(p => p.GrandTotal > 0 ? p.GrandTotal : p.TotalAmount ?? 0m);
        var totalCollections = collections.Sum(c => c.Amount);
        var totalCashSales = sales
            .Where(s => s.PaymentType == "Cash")
            .Sum(s => s.GrandTotal > 0 ? s.GrandTotal : s.TotalAmount ?? 0m);
        var totalCreditSales = sales
            .Where(s => s.PaymentType == "Credit")
            .Sum(s => s.GrandTotal > 0 ? s.GrandTotal : s.TotalAmount ?? 0m);
        var totalOutstanding = customers.Sum(c => c.OutstandingAmount);

        var highestPeriod = series.OrderByDescending(x => x.sales).FirstOrDefault();
        var lowestPeriod = series.OrderBy(x => x.sales).FirstOrDefault();

        var productLookup = products.ToDictionary(p => p.Id, p => p);
        var saleLines = sales.SelectMany(s =>
            s.Items.Count > 0
                ? s.Items.Select(i => new { i.ProductId, i.Quantity, i.TotalAmount })
                : s.ProductId.HasValue && s.Quantity.HasValue
                    ? new[] { new { ProductId = s.ProductId.Value, Quantity = s.Quantity.Value, TotalAmount = s.TotalAmount ?? 0m } }
                    : Array.Empty<object>().Select(_ => new { ProductId = 0, Quantity = 0, TotalAmount = 0m }));

        var topProducts = saleLines
            .GroupBy(x => x.ProductId)
            .Select(g =>
            {
                productLookup.TryGetValue(g.Key, out var prod);
                return new
                {
                    productId = g.Key,
                    name = prod?.Name ?? $"Product #{g.Key}",
                    quantitySold = g.Sum(x => x.Quantity),
                    revenue = g.Sum(x => x.TotalAmount)
                };
            })
            .OrderByDescending(x => x.revenue)
            .ThenByDescending(x => x.quantitySold)
            .Take(5)
            .ToList();

        var avgPurchaseRate = products.Count > 0
            ? Math.Round(products.Average(p => p.PurchasePrice), 2)
            : 0m;
        var avgSellingRate = products.Count > 0
            ? Math.Round(products.Average(p => p.SellingPrice), 2)
            : 0m;

        var inventorySummary = new
        {
            totalProducts = products.Count,
            activeProducts = products.Count(p => p.IsActive),
            totalStockUnits = products.Sum(p => p.Stock),
            lowStockCount = products.Count(p => p.Stock > 0 && p.Stock <= 10),
            outOfStockCount = products.Count(p => p.Stock <= 0),
            stockValue = products.Sum(p => p.Stock * p.PurchasePrice)
        };

        return Ok(new
        {
            period = normalized,
            totals = new
            {
                sales = totalSales,
                purchases = totalPurchases,
                collections = totalCollections,
                cashSales = totalCashSales,
                creditSales = totalCreditSales,
                outstanding = totalOutstanding
            },
            currentPeriod = new
            {
                label = buckets.Last().Label,
                sales = currentSales,
                purchases = currentPurchases,
                collections = currentCollections,
                salesGrowthPct = GrowthPct(currentSales, prevSales),
                purchasesGrowthPct = GrowthPct(currentPurchases, prevPurchases),
                collectionsGrowthPct = GrowthPct(currentCollections, prevCollections)
            },
            highestSalesPeriod = highestPeriod is null
                ? null
                : new { highestPeriod.label, amount = highestPeriod.sales },
            lowestSalesPeriod = lowestPeriod is null
                ? null
                : new { lowestPeriod.label, amount = lowestPeriod.sales },
            averageRates = new
            {
                purchaseRate = avgPurchaseRate,
                sellingRate = avgSellingRate
            },
            inventorySummary,
            topProducts,
            series
        });
    }

    private static List<(string Label, DateTime Start, DateTime End)> BuildBuckets(
        string period,
        DateTime todayUtc)
    {
        var list = new List<(string, DateTime, DateTime)>();
        if (period == "daily")
        {
            for (int i = 6; i >= 0; i--)
            {
                var start = DateTime.SpecifyKind(todayUtc.AddDays(-i), DateTimeKind.Utc);
                var end = start.AddDays(1);
                list.Add((start.ToString("dd MMM"), start, end));
            }
        }
        else if (period == "weekly")
        {
            var diff = ((int)todayUtc.DayOfWeek + 6) % 7; // Monday start
            var currentWeekStart = DateTime.SpecifyKind(todayUtc.AddDays(-diff), DateTimeKind.Utc);
            for (int i = 5; i >= 0; i--)
            {
                var start = currentWeekStart.AddDays(-7 * i);
                var end = start.AddDays(7);
                list.Add(($"Wk {start:dd MMM}", start, end));
            }
        }
        else
        {
            var currentMonthStart = DateTime.SpecifyKind(
                new DateTime(todayUtc.Year, todayUtc.Month, 1),
                DateTimeKind.Utc);
            for (int i = 5; i >= 0; i--)
            {
                var start = currentMonthStart.AddMonths(-i);
                var end = start.AddMonths(1);
                list.Add((start.ToString("MMM yy"), start, end));
            }
        }
        return list;
    }
}
