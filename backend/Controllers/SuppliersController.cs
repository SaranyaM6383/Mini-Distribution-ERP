using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Models;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SuppliersController : ControllerBase
{
    private readonly AppDbContext _context;

    public SuppliersController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetSuppliers(CancellationToken cancellationToken)
    {
        var suppliers = await _context.Suppliers
            .AsNoTracking()
            .OrderBy(s => s.Name)
            .ThenBy(s => s.Id)
            .ToListAsync(cancellationToken);
        return Ok(suppliers);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetSupplier(int id, CancellationToken cancellationToken)
    {
        var supplier = await _context.Suppliers
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);
        return supplier is null ? NotFound("Supplier not found.") : Ok(supplier);
    }

    [HttpPost]
    public async Task<IActionResult> AddSupplier(
        Supplier request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Supplier name is required.");

        var supplier = new Supplier
        {
            Name = request.Name.Trim(),
            Phone = (request.Phone ?? string.Empty).Trim(),
            Address = (request.Address ?? string.Empty).Trim()
        };

        _context.Suppliers.Add(supplier);
        await _context.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetSupplier), new { id = supplier.Id }, supplier);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateSupplier(
        int id,
        Supplier request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Supplier name is required.");

        var supplier = await _context.Suppliers
            .FirstOrDefaultAsync(s => s.Id == id, cancellationToken);
        if (supplier is null)
            return NotFound("Supplier not found.");

        supplier.Name = request.Name.Trim();
        supplier.Phone = (request.Phone ?? string.Empty).Trim();
        supplier.Address = (request.Address ?? string.Empty).Trim();

        await _context.SaveChangesAsync(cancellationToken);
        return Ok(supplier);
    }
}