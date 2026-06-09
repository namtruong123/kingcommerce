using KingCommerce.API.Data;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.DTOs.Admin;
using KingCommerce.API.DTOs.Catalog;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/categories")]
public class AdminCategoriesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminCategoriesController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    [HasPermission("product.view")]
    public async Task<ActionResult<List<CategoryDto>>> GetAll()
    {
        return await _context.Categories
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.Name)
            .Select(x => new CategoryDto { Id = x.Id, Name = x.Name, Slug = x.Slug, ParentId = x.ParentId })
            .ToListAsync();
    }

    [HttpPost]
    [HasPermission("product.update")]
    public async Task<ActionResult<CategoryDto>> Create(CategoryUpsertDto dto)
    {
        var category = new Category
        {
            Name = dto.Name.Trim(),
            Slug = string.IsNullOrWhiteSpace(dto.Slug) ? SlugHelper.Create(dto.Name) : SlugHelper.Create(dto.Slug)
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        return Ok(new CategoryDto { Id = category.Id, Name = category.Name, Slug = category.Slug, ParentId = category.ParentId });
    }

    [HttpPut("{id:guid}")]
    [HasPermission("product.update")]
    public async Task<ActionResult<CategoryDto>> Update(Guid id, CategoryUpsertDto dto)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category is null || category.IsDeleted)
            return NotFound();

        category.Name = dto.Name.Trim();
        category.Slug = string.IsNullOrWhiteSpace(dto.Slug) ? SlugHelper.Create(dto.Name) : SlugHelper.Create(dto.Slug);
        category.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(new CategoryDto { Id = category.Id, Name = category.Name, Slug = category.Slug, ParentId = category.ParentId });
    }

    [HttpDelete("{id:guid}")]
    [HasPermission("product.delete")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category is null || category.IsDeleted)
            return NotFound();

        category.IsDeleted = true;
        category.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
