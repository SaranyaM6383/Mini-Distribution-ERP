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
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _context.Categories
            .OrderBy(c => c.Id)
            .ToListAsync();

        return Ok(categories);
    }

    // GET: api/Categories/1
    [HttpGet("{id}")]
    public async Task<IActionResult> GetCategory(int id)
    {
        var category = await _context.Categories.FindAsync(id);

        if (category == null)
            return NotFound("Category not found");

        return Ok(category);
    }

    // POST: api/Categories
    [HttpPost]
    public async Task<IActionResult> CreateCategory(Category category)
    {
        if (string.IsNullOrWhiteSpace(category.Name))
            return BadRequest("Category name is required");

        if (string.IsNullOrWhiteSpace(category.Code))
            return BadRequest("Category code is required");

        category.Name = category.Name.Trim();
        category.Code = category.Code.Trim();

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetCategory),
            new { id = category.Id },
            category
        );
    }

    // PUT: api/Categories/1
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateCategory(
        int id, Category request)
    {
        var category = await _context.Categories.FindAsync(id);

        if (category == null)
            return NotFound("Category not found");

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("Category name is required");

        if (string.IsNullOrWhiteSpace(request.Code))
            return BadRequest("Category code is required");

        category.Name = request.Name.Trim();
        category.Code = request.Code.Trim();
        category.Description = request.Description;
        category.IsActive = request.IsActive;

        await _context.SaveChangesAsync();

        return Ok(category);
    }

    // PATCH: api/Categories/1/status
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> ToggleStatus(int id)
    {
        var category = await _context.Categories.FindAsync(id);

        if (category == null)
            return NotFound("Category not found");

        category.IsActive = !category.IsActive;

        await _context.SaveChangesAsync();

        return Ok(category);
    }
}