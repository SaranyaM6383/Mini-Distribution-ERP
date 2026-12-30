using backend.Data;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class PurchasesController : ControllerBase
{
    private readonly AppDbContext _context;

    public PurchasesController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetPurchases(CancellationToken cancellationToken)
    {
        var purchases = await _context.Purchases
            .AsNoTracking()
            .Include(purchase => purchase.Items)
            .OrderByDescending(purchase => purchase.PurchaseDate)
            .ThenByDescending(purchase => purchase.Id)
            .ToListAsync(cancellationToken);

        return Ok(purchases);
    }

    [HttpPost]
    public async Task<IActionResult> AddPurchase(
        PurchaseRequest request,
        CancellationToken cancellationToken)
    {
        var requestedItems = request.Items is { Count: > 0 } requestItems
            ? requestItems
            : request.ProductId.HasValue &&
              request.Quantity.HasValue &&
              request.UnitPrice.HasValue
                ? new List<PurchaseItemRequest>
                {
                    new()
                    {
                        ProductId = request.ProductId.Value,
                        Quantity = request.Quantity.Value,
                        UnitPrice = request.UnitPrice.Value
                    }
                }
                : new List<PurchaseItemRequest>();

        if (request.SupplierId <= 0 ||
            requestedItems.Count == 0 ||
            requestedItems.Any(item =>
                item.ProductId <= 0 ||
                item.Quantity <= 0 ||
                item.UnitPrice <= 0 ||
                item.TaxPercentage < 0))
        {
            return BadRequest("A supplier and at least one valid purchase item are required.");
        }

        var idempotencyKey = string.IsNullOrWhiteSpace(request.IdempotencyKey)
            ? null
            : request.IdempotencyKey.Trim();
        if (idempotencyKey is { Length: > 100 })
            return BadRequest("IdempotencyKey cannot exceed 100 characters.");

        await using var transaction =
            await _context.Database.BeginTransactionAsync(cancellationToken);

        if (idempotencyKey is not null)
        {
            await TransactionSupport.AcquireIdempotencyLockAsync(
                _context.Database,
                idempotencyKey,
                cancellationToken);

            var existingPurchase = await _context.Purchases
                .AsNoTracking()
                .Include(purchase => purchase.Items)
                .SingleOrDefaultAsync(
                    purchase => purchase.IdempotencyKey == idempotencyKey,
                    cancellationToken);
            if (existingPurchase is not null)
            {
                var existingNotes = string.IsNullOrWhiteSpace(request.Notes)
                    ? null
                    : request.Notes.Trim();
                return HasSameRequest(
                    existingPurchase,
                    request.SupplierId,
                    requestedItems,
                    existingNotes,
                    request.PurchaseDate)
                    ? Ok(existingPurchase)
                    : Conflict("Idempotency key was already used for a different purchase.");
            }
        }

        var supplierExists = await _context.Suppliers
            .AnyAsync(supplier => supplier.Id == request.SupplierId, cancellationToken);
        if (!supplierExists)
            return NotFound("Supplier not found.");

        var quantitiesByProduct = requestedItems
            .GroupBy(item => item.ProductId)
            .ToDictionary(group => group.Key, group => group.Sum(item => item.Quantity));
        var productIds = quantitiesByProduct.Keys.OrderBy(id => id).ToArray();
        var existingProductIds = await _context.Products
            .Where(product => productIds.Contains(product.Id))
            .Select(product => product.Id)
            .ToListAsync(cancellationToken);

        if (existingProductIds.Count != productIds.Length)
            return NotFound("One or more products were not found.");

        var items = requestedItems.Select(requestedItem =>
        {
            var subTotal = requestedItem.Quantity * requestedItem.UnitPrice;
            var taxAmount = Math.Round(
                subTotal * requestedItem.TaxPercentage / 100m,
                2,
                MidpointRounding.AwayFromZero);

            return new PurchaseItem
            {
                ProductId = requestedItem.ProductId,
                Quantity = requestedItem.Quantity,
                UnitPrice = requestedItem.UnitPrice,
                TaxPercentage = requestedItem.TaxPercentage,
                TaxAmount = taxAmount,
                TotalAmount = subTotal + taxAmount
            };
        }).ToList();

        foreach (var (productId, quantity) in quantitiesByProduct.OrderBy(item => item.Key))
        {
            var updatedRows = await _context.Products
                .Where(product => product.Id == productId)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        product => product.Stock,
                        product => product.Stock + quantity),
                    cancellationToken);

            if (updatedRows != 1)
                return NotFound("A product was removed while this purchase was being saved.");
        }

        var subTotalAmount = items.Sum(item => item.Quantity * item.UnitPrice);
        var totalTax = items.Sum(item => item.TaxAmount);
        var grandTotal = subTotalAmount + totalTax;
        var now = DateTime.UtcNow;
        var purchaseDate = request.PurchaseDate.HasValue
            ? DateTime.SpecifyKind(request.PurchaseDate.Value, DateTimeKind.Utc)
            : now;
        var legacyItem = items.Count == 1 ? items[0] : null;

        var purchase = new Purchase
        {
            SupplierId = request.SupplierId,
            ProductId = legacyItem?.ProductId,
            Quantity = legacyItem?.Quantity,
            UnitPrice = legacyItem?.UnitPrice,
            TotalAmount = grandTotal,
            PurchaseDate = purchaseDate,
            CreatedAt = now,
            SubTotal = subTotalAmount,
            TotalTax = totalTax,
            GrandTotal = grandTotal,
            InvoiceNumber = $"PUR-{Guid.NewGuid():N}",
            IdempotencyKey = idempotencyKey,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            Items = items
        };

        _context.Purchases.Add(purchase);
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(purchase);
    }

    private static bool HasSameRequest(
        Purchase purchase,
        int supplierId,
        IReadOnlyCollection<PurchaseItemRequest> requestedItems,
        string? notes,
        DateTime? purchaseDate)
    {
        if (purchase.SupplierId != supplierId ||
            purchase.Notes != notes ||
            purchase.Items.Count != requestedItems.Count ||
            (purchaseDate.HasValue &&
             purchase.PurchaseDate != DateTime.SpecifyKind(
                 purchaseDate.Value,
                 DateTimeKind.Utc)))
        {
            return false;
        }

        var existingItems = purchase.Items
            .OrderBy(item => item.ProductId)
            .ThenBy(item => item.Quantity)
            .ThenBy(item => item.UnitPrice)
            .ThenBy(item => item.TaxPercentage)
            .ToArray();
        var retryItems = requestedItems
            .OrderBy(item => item.ProductId)
            .ThenBy(item => item.Quantity)
            .ThenBy(item => item.UnitPrice)
            .ThenBy(item => item.TaxPercentage)
            .ToArray();

        return existingItems.Zip(retryItems).All(pair =>
            pair.First.ProductId == pair.Second.ProductId &&
            pair.First.Quantity == pair.Second.Quantity &&
            pair.First.UnitPrice == pair.Second.UnitPrice &&
            pair.First.TaxPercentage == pair.Second.TaxPercentage);
    }
}

public sealed class PurchaseRequest
{
    public int SupplierId { get; set; }
    public int? ProductId { get; set; }
    public int? Quantity { get; set; }
    public decimal? UnitPrice { get; set; }
    public DateTime? PurchaseDate { get; set; }
    public string? IdempotencyKey { get; set; }
    public string? Notes { get; set; }
    public List<PurchaseItemRequest>? Items { get; set; } = new();
}

public sealed class PurchaseItemRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TaxPercentage { get; set; }
}
