using backend.Data;
using backend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ProductsController : ControllerBase
{
    private readonly AppDbContext _context;

    public ProductsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetProducts(CancellationToken cancellationToken)
    {
        var products = await _context.Products
            .AsNoTracking()
            .OrderBy(product => product.Name)
            .ThenBy(product => product.Id)
            .ToListAsync(cancellationToken);

        return Ok(products);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetProduct(
        int id,
        CancellationToken cancellationToken)
    {
        var product = await _context.Products
            .AsNoTracking()
            .SingleOrDefaultAsync(product => product.Id == id, cancellationToken);

        return product is null
            ? NotFound("Product not found.")
            : Ok(product);
    }

    [HttpPost]
    public async Task<IActionResult> AddProduct(
        Product request,
        CancellationToken cancellationToken)
    {
        if (!IsValid(request))
            return BadRequest("Name and positive prices are required.");

        var product = new Product
        {
            Name = request.Name.Trim(),
            Category = request.Category.Trim(),
            PurchasePrice = request.PurchasePrice,
            SellingPrice = request.SellingPrice,
            Stock = 0,
            IsActive = true
        };

        _context.Products.Add(product);
        await _context.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetProduct),
            new { id = product.Id },
            product);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateProduct(
        int id,
        Product request,
        CancellationToken cancellationToken)
    {
        if (!IsValid(request))
            return BadRequest("Name and positive prices are required.");

        var product = await _context.Products
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (product is null)
            return NotFound("Product not found.");

        product.Name = request.Name.Trim();
        product.Category = request.Category.Trim();
        product.PurchasePrice = request.PurchasePrice;
        product.SellingPrice = request.SellingPrice;

        await _context.SaveChangesAsync(cancellationToken);
        return Ok(product);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> ToggleStatus(
        int id,
        CancellationToken cancellationToken)
    {
        var product = await _context.Products
            .SingleOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (product is null)
            return NotFound("Product not found.");

        product.IsActive = !product.IsActive;
        await _context.SaveChangesAsync(cancellationToken);

        return Ok(product);
    }

    private static bool IsValid(Product product) =>
        !string.IsNullOrWhiteSpace(product.Name) &&
        product.PurchasePrice > 0 &&
        product.SellingPrice > 0;
}
