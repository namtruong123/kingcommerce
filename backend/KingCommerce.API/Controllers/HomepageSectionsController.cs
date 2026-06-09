using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/homepage-sections")]
public class HomepageSectionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IMemoryCache _cache;

    public HomepageSectionsController(ApplicationDbContext context, IMemoryCache cache)
    {
        _context = context;
        _cache = cache;
    }

    [HttpGet]
    public async Task<ActionResult<List<HomepageSection>>> GetActive()
    {
        Response.Headers.CacheControl = "public, max-age=120, stale-while-revalidate=300";
        const string cacheKey = "public:homepage-sections:active:v1";
        if (_cache.TryGetValue(cacheKey, out List<HomepageSection>? cached) && cached is not null)
            return Ok(cached);

        var sections = await _context.HomepageSections
            .AsNoTracking()
            .Where(x => !x.IsDeleted && x.IsActive)
            .OrderBy(x => x.SortOrder)
            .ToListAsync();

        _cache.Set(cacheKey, sections, TimeSpan.FromMinutes(2));
        return Ok(sections);
    }
}
