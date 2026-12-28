using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Models;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SalesController : ControllerBase
{
    private readonly AppDbContext _context;

    public SalesController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetSales()
    {
        var sales = await _context.Sales.ToListAsync();
        return Ok(sales);
    }

    [HttpPost]
    public async Task<IActionResult> AddSale(SaleRequest request)
    {
        if (request.Quantity <= 0 || request.UnitPrice <= 0)
            return BadRequest("Invalid quantity or price");

        if (request.PaymentType != "Cash" &&
            request.PaymentType != "Credit")
            return BadRequest("Payment type must be Cash or Credit");

        var customer = await _context.Customers
            .FindAsync(request.CustomerId);

        var product = await _context.Products
            .FindAsync(request.ProductId);

        if (customer == null || product == null)
            return NotFound("Customer or product not found");

        if (product.Stock < request.Quantity)
            return BadRequest("Insufficient stock");

        var total = request.Quantity * request.UnitPrice;

        var sale = new Sale
        {
            CustomerId = request.CustomerId,
            ProductId = request.ProductId,
            Quantity = request.Quantity,
            UnitPrice = request.UnitPrice,
            TotalAmount = total,
            PaymentType = request.PaymentType,
            SaleDate = DateTime.UtcNow
        };

        product.Stock -= request.Quantity;

        if (request.PaymentType == "Credit")
        {
            customer.OutstandingAmount += total;
        }

        _context.Sales.Add(sale);
        await _context.SaveChangesAsync();

        return Ok(sale);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteSale(int id)
    {
        var sale = await _context.Sales.FindAsync(id);

        if (sale == null)
            return NotFound("Sale not found");

        var product = await _context.Products
            .FindAsync(sale.ProductId);

        if (product == null)
            return NotFound("Product not found");

        product.Stock += sale.Quantity;

        if (sale.PaymentType == "Credit")
        {
            var customer = await _context.Customers
                .FindAsync(sale.CustomerId);

            if (customer == null)
                return NotFound("Customer not found");

            if (customer.OutstandingAmount < sale.TotalAmount)
                return BadRequest("Cannot reverse this credit sale after collections");

            customer.OutstandingAmount -= sale.TotalAmount;
        }

        _context.Sales.Remove(sale);
        await _context.SaveChangesAsync();

        return Ok("Sale reversed successfully");
    }
}

public class SaleRequest
{
    public int CustomerId { get; set; }
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public string PaymentType { get; set; } = "";
}