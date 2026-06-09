using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/banners")]
public class BannersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public BannersController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<List<Banner>>> GetActive([FromQuery] string? position = null)
    {
        var query = _context.Banners
            .AsNoTracking()
            .Where(x => !x.IsDeleted && x.IsActive);

        if (!string.IsNullOrWhiteSpace(position))
        {
            var normalizedPosition = position.Trim().ToLowerInvariant();
            query = query.Where(x => x.Position == normalizedPosition);
        }

        var banners = await query
            .OrderBy(x => x.SortOrder)
            .ThenByDescending(x => x.CreatedAt)
            .ToListAsync();

        return Ok(banners);
    }
}
