using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Models;

namespace backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CollectionsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public CollectionsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetCollections()
        {
            return Ok(await _context.Collections.ToListAsync());
        }

        [HttpPost]
        public async Task<IActionResult> CreateCollection(CollectionRequest request)
        {
            if (request.Amount <= 0)
                return BadRequest("Amount must be greater than zero");

            var customer = await _context.Customers
                .FindAsync(request.CustomerId);

            if (customer == null)
                return NotFound("Customer not found");

            if (request.Amount > customer.OutstandingAmount)
                return BadRequest("Amount exceeds outstanding balance");

            var collection = new Collection
            {
                CustomerId = request.CustomerId,
                Amount = request.Amount,
                CollectionDate = DateTime.UtcNow
            };

            customer.OutstandingAmount -= request.Amount;

            _context.Collections.Add(collection);

            await _context.SaveChangesAsync();

            return Ok(collection);
        }
    }

    public class CollectionRequest
    {
        public int CustomerId { get; set; }
        public decimal Amount { get; set; }
    }
}