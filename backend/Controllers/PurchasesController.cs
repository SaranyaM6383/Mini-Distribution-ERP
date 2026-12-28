using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Models;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PurchasesController : ControllerBase
{
    private readonly AppDbContext _context;

    public PurchasesController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetPurchases()
    {
        var purchases = await _context.Purchases.ToListAsync();
        return Ok(purchases);
    }

    [HttpPost]
    public async Task<IActionResult> AddPurchase(PurchaseRequest request)
    {
        if (request.Quantity <= 0 || request.UnitPrice <= 0)
            return BadRequest("Invalid quantity or price");

        var supplier = await _context.Suppliers
            .FindAsync(request.SupplierId);

        var product = await _context.Products
            .FindAsync(request.ProductId);

        if (supplier == null || product == null)
            return NotFound("Supplier or product not found");

        var purchase = new Purchase
        {
            SupplierId = request.SupplierId,
            ProductId = request.ProductId,
            Quantity = request.Quantity,
            UnitPrice = request.UnitPrice,
            TotalAmount = request.Quantity * request.UnitPrice,
            PurchaseDate = DateTime.UtcNow
        };

        product.Stock += request.Quantity;

        _context.Purchases.Add(purchase);

        await _context.SaveChangesAsync();

        return Ok(purchase);
    }
}

public class PurchaseRequest
{
    public int SupplierId { get; set; }
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}