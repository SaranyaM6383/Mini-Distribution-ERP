using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Models;

namespace backend.Controllers;

[Route("api/[controller]")]
[ApiController]
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _context;

    public CategoriesController(AppDbContext context)
    {
        _context = context;
    }

    // GET: api/Categories
    [HttpGet]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        var categories = await _context.Categories
            .AsNoTracking()
            .OrderBy(c => c.Id)
            .ToListAsync(cancellationToken);

        return Ok(categories);
    }

    // GET: api/Categories/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetCategory(int id, CancellationToken cancellationToken)
    {
        var category = await _context.Categories
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (category == null)
            return NotFound("Category not found.");

        return Ok(category);
    }

    // POST: api/Categories
    [HttpPost]
    public async Task<IActionResult> CreateCategory(
        Category category,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(category.Name))
            return BadRequest("Category name is required.");

        if (string.IsNullOrWhiteSpace(category.Code))
            return BadRequest("Category code is required.");

        var normalizedName = category.Name.Trim().ToLower();
        var normalizedCode = category.Code.Trim().ToLower();

        var duplicateExists = await _context.Categories.AnyAsync(
            c => c.Name.ToLower() == normalizedName || c.Code.ToLower() == normalizedCode,
            cancellationToken);
        if (duplicateExists)
            return Conflict("A category with this name or code already exists.");

        category.Name = category.Name.Trim();
        category.Code = category.Code.Trim();
        category.Description = (category.Description ?? string.Empty).Trim();

        _context.Categories.Add(category);
        await _context.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetCategory),
            new { id = category.Id },
            category
        );
    }

    // PUT: api/Categories/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCategory(
        int id,
        Category request,
        CancellationToken cancellationToken)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (category == null)
            return NotFound("Category not found.");

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Category name is required.");

        if (string.IsNullOrWhiteSpace(request.Code))
            return BadRequest("Category code is required.");

        var normalizedName = request.Name.Trim().ToLower();
        var normalizedCode = request.Code.Trim().ToLower();

        var duplicateExists = await _context.Categories.AnyAsync(
            c => c.Id != id &&
                 (c.Name.ToLower() == normalizedName || c.Code.ToLower() == normalizedCode),
            cancellationToken);
        if (duplicateExists)
            return Conflict("A category with this name or code already exists.");

        category.Name = request.Name.Trim();
        category.Code = request.Code.Trim();
        category.Description = (request.Description ?? string.Empty).Trim();
        category.IsActive = request.IsActive;

        await _context.SaveChangesAsync(cancellationToken);

        return Ok(category);
    }

    // PATCH: api/Categories/1/status
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> ToggleStatus(
        int id,
        [FromBody] CategoryStatusRequest? request = null,
        CancellationToken cancellationToken = default)
    {
        var category = await _context.Categories
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (category == null)
            return NotFound("Category not found.");

        category.IsActive = request?.IsActive ?? !category.IsActive;

        await _context.SaveChangesAsync(cancellationToken);

        return Ok(category);
    }
}

public sealed class CategoryStatusRequest
{
    public bool? IsActive { get; set; }
}