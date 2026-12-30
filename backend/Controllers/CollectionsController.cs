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
        public async Task<IActionResult> GetCollections(CancellationToken cancellationToken)
        {
            var collections = await _context.Collections
                .AsNoTracking()
                .OrderByDescending(collection => collection.CollectionDate)
                .ThenByDescending(collection => collection.Id)
                .ToListAsync(cancellationToken);

            return Ok(collections);
        }

        [HttpPost]
        public async Task<IActionResult> CreateCollection(
            CollectionRequest request,
            CancellationToken cancellationToken)
        {
            if (request.CustomerId <= 0 || request.Amount <= 0)
                return BadRequest("A customer and an amount greater than zero are required.");

            await using var transaction =
                await _context.Database.BeginTransactionAsync(cancellationToken);

            var customerExists = await _context.Customers
                .AnyAsync(customer => customer.Id == request.CustomerId, cancellationToken);
            if (!customerExists)
                return NotFound("Customer not found.");

            var updatedRows = await _context.Customers
                .Where(customer =>
                    customer.Id == request.CustomerId &&
                    customer.OutstandingAmount >= request.Amount)
                .ExecuteUpdateAsync(
                    setters => setters.SetProperty(
                        customer => customer.OutstandingAmount,
                        customer => customer.OutstandingAmount - request.Amount),
                    cancellationToken);
            if (updatedRows != 1)
                return BadRequest("Amount exceeds outstanding balance.");

            var collectionDate = request.CollectionDate.HasValue
                ? DateTime.SpecifyKind(request.CollectionDate.Value, DateTimeKind.Utc)
                : DateTime.UtcNow;

            var collection = new Collection
            {
                CustomerId = request.CustomerId,
                Amount = request.Amount,
                CollectionDate = collectionDate
            };

            _context.Collections.Add(collection);
            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return Ok(collection);
        }
    }

    public class CollectionRequest
    {
        public int CustomerId { get; set; }
        public decimal Amount { get; set; }
        public DateTime? CollectionDate { get; set; }
    }
}