using backend.Data;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class SalesController : ControllerBase
{
    private readonly AppDbContext _context;

    public SalesController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetSales(CancellationToken cancellationToken)
    {
        var sales = await _context.Sales
            .AsNoTracking()
            .Include(sale => sale.Items)
            .OrderByDescending(sale => sale.SaleDate)
            .ThenByDescending(sale => sale.Id)
            .ToListAsync(cancellationToken);

        return Ok(sales);
    }

    [HttpPost]
    public async Task<IActionResult> AddSale(
        SaleRequest request,
        CancellationToken cancellationToken)
    {
        var requestedItems = request.Items is { Count: > 0 } requestItems
            ? requestItems
            : request.ProductId.HasValue &&
              request.Quantity.HasValue &&
              request.UnitPrice.HasValue
                ? new List<SaleItemRequest>
                {
                    new()
                    {
                        ProductId = request.ProductId.Value,
                        Quantity = request.Quantity.Value,
                        UnitPrice = request.UnitPrice.Value
                    }
                }
                : new List<SaleItemRequest>();

        if (request.CustomerId <= 0 ||
            requestedItems.Count == 0 ||
            requestedItems.Any(item =>
                item.ProductId <= 0 ||
                item.Quantity <= 0 ||
                item.UnitPrice < 0 ||
                item.TaxPercentage < 0))
        {
            return BadRequest("A customer and at least one valid sale item are required.");
        }

        if (request.PaymentType is not ("Cash" or "Credit"))
            return BadRequest("Payment type must be Cash or Credit.");

        var idempotencyKey = string.IsNullOrWhiteSpace(request.IdempotencyKey)
            ? null
            : request.IdempotencyKey.Trim();
        if (idempotencyKey is { Length: > 100 })
            return BadRequest("IdempotencyKey cannot exceed 100 characters.");

        var items = requestedItems.Select(requestedItem =>
        {
            var subTotal = requestedItem.Quantity * requestedItem.UnitPrice;
            var taxAmount = Math.Round(
                subTotal * requestedItem.TaxPercentage / 100m,
                2,
                MidpointRounding.AwayFromZero);

            return new SaleItem
            {
                ProductId = requestedItem.ProductId,
                Quantity = requestedItem.Quantity,
                UnitPrice = requestedItem.UnitPrice,
                TaxPercentage = requestedItem.TaxPercentage,
                TaxAmount = taxAmount,
                TotalAmount = subTotal + taxAmount
            };
        }).ToList();
        var subTotalAmount = items.Sum(item => item.Quantity * item.UnitPrice);
        var totalTax = items.Sum(item => item.TaxAmount);
        var grandTotal = subTotalAmount + totalTax;
        if (request.PaymentType == "Cash" &&
            request.PaidAmount.HasValue &&
            request.PaidAmount.Value != grandTotal)
        {
            return BadRequest("Cash sales must be paid in full.");
        }

        var paidAmount = request.PaymentType == "Cash"
            ? grandTotal
            : request.PaidAmount ?? 0m;
        if (paidAmount < 0 || paidAmount > grandTotal)
            return BadRequest("Paid amount must be between zero and the sale total.");

        var balanceAmount = request.PaymentType == "Cash" ? 0m : grandTotal - paidAmount;
        var notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();

        await using var transaction =
            await _context.Database.BeginTransactionAsync(cancellationToken);

        if (idempotencyKey is not null)
        {
            await TransactionSupport.AcquireIdempotencyLockAsync(
                _context.Database,
                idempotencyKey,
                cancellationToken);

            var existingSale = await _context.Sales
                .AsNoTracking()
                .Include(sale => sale.Items)
                .SingleOrDefaultAsync(
                    sale => sale.IdempotencyKey == idempotencyKey,
                    cancellationToken);
            if (existingSale is not null)
            {
                return HasSameRequest(
                    existingSale,
                    request.CustomerId,
                    request.PaymentType,
                    paidAmount,
                    notes,
                    items,
                    request.SaleDate)
                    ? Ok(existingSale)
                    : Conflict("Idempotency key was already used for a different sale.");
            }
        }

        var customerExists = await _context.Customers
            .AnyAsync(customer => customer.Id == request.CustomerId, cancellationToken);
        if (!customerExists)
            return NotFound("Customer not found.");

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

        foreach (var (productId, quantity) in quantitiesByProduct.OrderBy(item => item.Key))
        {
            var updatedRows = await _context.Products
                .Where(product => product.Id == productId && product.Stock >= quantity)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        product => product.Stock,
                        product => product.Stock - quantity),
                    cancellationToken);

            if (updatedRows != 1)
            {
                var productStillExists = await _context.Products
                    .AnyAsync(product => product.Id == productId, cancellationToken);
                return productStillExists
                    ? BadRequest("Insufficient stock for one or more products.")
                    : NotFound("A product was removed while this sale was being saved.");
            }
        }

        if (balanceAmount > 0)
        {
            var updatedCustomer = await _context.Customers
                .Where(customer => customer.Id == request.CustomerId)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        customer => customer.OutstandingAmount,
                        customer => customer.OutstandingAmount + balanceAmount),
                    cancellationToken);

            if (updatedCustomer != 1)
                return NotFound("Customer was removed while this sale was being saved.");
        }

        var now = DateTime.UtcNow;
        var saleDate = request.SaleDate.HasValue
            ? DateTime.SpecifyKind(request.SaleDate.Value, DateTimeKind.Utc)
            : now;
        var legacyItem = items.Count == 1 ? items[0] : null;
        var sale = new Sale
        {
            CustomerId = request.CustomerId,
            ProductId = legacyItem?.ProductId,
            Quantity = legacyItem?.Quantity,
            UnitPrice = legacyItem?.UnitPrice,
            TotalAmount = grandTotal,
            PaymentType = request.PaymentType,
            SaleDate = saleDate,
            CreatedAt = now,
            SubTotal = subTotalAmount,
            TotalTax = totalTax,
            GrandTotal = grandTotal,
            PaidAmount = paidAmount,
            BalanceAmount = balanceAmount,
            InvoiceNumber = $"SAL-{Guid.NewGuid():N}",
            IdempotencyKey = idempotencyKey,
            Notes = notes,
            Items = items
        };

        _context.Sales.Add(sale);
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(sale);
    }

    private static bool HasSameRequest(
        Sale sale,
        int customerId,
        string paymentType,
        decimal paidAmount,
        string? notes,
        IReadOnlyCollection<SaleItem> requestedItems,
        DateTime? saleDate)
    {
        if (sale.CustomerId != customerId ||
            sale.PaymentType != paymentType ||
            sale.PaidAmount != paidAmount ||
            sale.Notes != notes ||
            sale.Items.Count != requestedItems.Count ||
            (saleDate.HasValue &&
             sale.SaleDate != DateTime.SpecifyKind(
                 saleDate.Value,
                 DateTimeKind.Utc)))
        {
            return false;
        }

        var existingItems = sale.Items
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

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteSale(
        int id,
        CancellationToken cancellationToken)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(cancellationToken);

        var sale = await _context.Sales
            .Include(existingSale => existingSale.Items)
            .FirstOrDefaultAsync(existingSale => existingSale.Id == id, cancellationToken);
        if (sale is null)
            return NotFound("Sale not found.");

        var items = sale.Items.Count > 0
            ? sale.Items.ToList()
            : sale.ProductId.HasValue && sale.Quantity.HasValue
                ? new List<SaleItem>
                {
                    new()
                    {
                        ProductId = sale.ProductId.Value,
                        Quantity = sale.Quantity.Value
                    }
                }
                : new List<SaleItem>();
        if (items.Count == 0)
            return BadRequest("Sale has no product items to reverse.");

        var quantitiesByProduct = items
            .GroupBy(item => item.ProductId)
            .ToDictionary(group => group.Key, group => group.Sum(item => item.Quantity));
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
                return NotFound("One or more products were not found.");
        }

        var saleTotal = sale.GrandTotal > 0
            ? sale.GrandTotal
            : sale.TotalAmount ?? items.Sum(item => item.TotalAmount);
        var outstandingBalance = sale.BalanceAmount ??
            (sale.PaymentType == "Credit" ? saleTotal : 0m);
        if (outstandingBalance > 0)
        {
            var updatedCustomer = await _context.Customers
                .Where(customer =>
                    customer.Id == sale.CustomerId &&
                    customer.OutstandingAmount >= outstandingBalance)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        customer => customer.OutstandingAmount,
                        customer => customer.OutstandingAmount - outstandingBalance),
                    cancellationToken);

            if (updatedCustomer != 1)
            {
                var customerExists = await _context.Customers
                    .AnyAsync(customer => customer.Id == sale.CustomerId, cancellationToken);
                return customerExists
                    ? BadRequest("Cannot reverse this sale after collections.")
                    : NotFound("Customer not found.");
            }
        }

        _context.Sales.Remove(sale);
        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok("Sale reversed successfully.");
    }
}

public sealed class SaleRequest
{
    public int CustomerId { get; set; }
    public int? ProductId { get; set; }
    public int? Quantity { get; set; }
    public decimal? UnitPrice { get; set; }
    public string PaymentType { get; set; } = "";
    public decimal? PaidAmount { get; set; }
    public DateTime? SaleDate { get; set; }
    public string? IdempotencyKey { get; set; }
    public string? Notes { get; set; }
    public List<SaleItemRequest>? Items { get; set; } = new();
}

public sealed class SaleItemRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TaxPercentage { get; set; }
}
