using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Catalog;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/brands")]
public class BrandsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IMemoryCache _cache;

    public BrandsController(ApplicationDbContext context, IMemoryCache cache)
    {
        _context = context;
        _cache = cache;
    }

    [HttpGet]
    public async Task<ActionResult<List<BrandDto>>> GetBrands()
    {
        Response.Headers.CacheControl = "public, max-age=300, stale-while-revalidate=600";
        if (_cache.TryGetValue("public:brands:v1", out List<BrandDto>? cached) && cached is not null)
            return Ok(cached);

        var brands = await _context.Brands
            .AsNoTracking()
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.Name)
            .Select(x => new BrandDto
            {
                Id = x.Id,
                Name = x.Name,
                Slug = x.Slug,
                Logo = x.Logo
            })
            .ToListAsync();

        _cache.Set("public:brands:v1", brands, TimeSpan.FromMinutes(10));
        return Ok(brands);
    }
}
