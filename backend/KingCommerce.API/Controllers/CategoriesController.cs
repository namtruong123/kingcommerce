using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Catalog;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/categories")]
public class CategoriesController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IMemoryCache _cache;

    public CategoriesController(ApplicationDbContext context, IMemoryCache cache)
    {
        _context = context;
        _cache = cache;
    }

    [HttpGet]
    public async Task<ActionResult<List<CategoryDto>>> GetCategories()
    {
        Response.Headers.CacheControl = "public, max-age=300, stale-while-revalidate=600";
        if (_cache.TryGetValue("public:categories:v1", out List<CategoryDto>? cached) && cached is not null)
            return Ok(cached);

        var categories = await _context.Categories
            .AsNoTracking()
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.Name)
            .ToListAsync();

        var categoryDtos = categories
            .Select(x => new CategoryDto
            {
                Id = x.Id,
                Name = x.Name,
                Slug = x.Slug,
                ParentId = x.ParentId
            })
            .ToList();

        var lookup = categoryDtos.ToDictionary(x => x.Id);

        foreach (var category in categoryDtos)
        {
            if (category.ParentId.HasValue && lookup.TryGetValue(category.ParentId.Value, out var parent))
            {
                parent.Children.Add(category);
            }
        }

        var roots = categoryDtos
            .Where(x => !x.ParentId.HasValue)
            .OrderBy(x => x.Name)
            .ToList();

        _cache.Set("public:categories:v1", roots, TimeSpan.FromMinutes(10));
        return Ok(roots);
    }
}
