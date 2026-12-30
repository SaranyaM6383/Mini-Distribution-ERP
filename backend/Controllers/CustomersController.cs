using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Models;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CustomersController : ControllerBase
{
    private readonly AppDbContext _context;

    public CustomersController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetCustomers(CancellationToken cancellationToken)
    {
        var customers = await _context.Customers
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);
        return Ok(customers);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetCustomer(int id, CancellationToken cancellationToken)
    {
        var customer = await _context.Customers
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);
        return customer is null ? NotFound("Customer not found.") : Ok(customer);
    }

    [HttpPost]
    public async Task<IActionResult> AddCustomer(
        Customer request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Customer name is required.");

        var customer = new Customer
        {
            Name = request.Name.Trim(),
            Phone = (request.Phone ?? string.Empty).Trim(),
            Address = (request.Address ?? string.Empty).Trim(),
            OutstandingAmount = 0m
        };

        _context.Customers.Add(customer);
        await _context.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetCustomer), new { id = customer.Id }, customer);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCustomer(
        int id,
        Customer request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Customer name is required.");

        var customer = await _context.Customers
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);
        if (customer is null)
            return NotFound("Customer not found.");

        customer.Name = request.Name.Trim();
        customer.Phone = (request.Phone ?? string.Empty).Trim();
        customer.Address = (request.Address ?? string.Empty).Trim();

        await _context.SaveChangesAsync(cancellationToken);
        return Ok(customer);
    }
}