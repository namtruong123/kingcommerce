using KingCommerce.API.DTOs.Product;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _service;
    private readonly ApplicationDbContext _context;

    public ProductsController(IProductService service, ApplicationDbContext context)
    {
        _service = service;
        _context = context;
    }

    [EnableRateLimiting("SearchStrict")]
    [HttpGet]
    public async Task<IActionResult> GetProducts([FromQuery] ProductQueryParams query)
    {
        Response.Headers.CacheControl = string.IsNullOrWhiteSpace(query.Search)
            ? "public, max-age=60, stale-while-revalidate=180"
            : "public, max-age=20, stale-while-revalidate=60";
        var result = await _service.SearchAsync(query);
        await LogNoResultSearchAsync(query.Search, result.TotalItems, "public");

        return Ok(new
        {
            data = result.Items,
            totalCount = result.TotalItems,
            pageCount = result.TotalPages,
            pageNumber = result.Page,
            pageSize = result.PageSize
        });
    }

    [HttpGet("featured")]
    public async Task<ActionResult<List<ProductResponseDto>>> GetFeatured([FromQuery] int limit = 12)
    {
        Response.Headers.CacheControl = "public, max-age=120, stale-while-revalidate=300";
        var result = await _service.GetFeaturedAsync(limit);
        return Ok(result);
    }

    [HttpGet("homepage")]
    public async Task<ActionResult<HomepageProductsDto>> GetHomepage()
    {
        Response.Headers.CacheControl = "public, max-age=120, stale-while-revalidate=300";
        var result = await _service.GetHomepageAsync();
        return Ok(result);
    }

    [EnableRateLimiting("SearchStrict")]
    [HttpGet("suggestions")]
    public async Task<IActionResult> GetSuggestions([FromQuery] string? search = null, [FromQuery] string? q = null, [FromQuery] string? category = null, [FromQuery] int limit = 8)
    {
        var keyword = string.IsNullOrWhiteSpace(search) ? q : search;
        var query = new ProductQueryParams
        {
            Search = keyword,
            Category = category,
            Page = 1,
            PageSize = Math.Clamp(limit, 1, 12),
            SortBy = string.IsNullOrWhiteSpace(keyword) ? "popularity" : "newest"
        };

        var result = await _service.SearchAsync(query);
        var suggestedKeywords = ProductSearchHelper.SuggestKeywords(ProductSearchHelper.CreateQuery(keyword));
        if (result.Items.Count == 0 && !string.IsNullOrWhiteSpace(keyword))
        {
            await LogNoResultSearchAsync(keyword, 0, "public", suggestedKeywords);
            result = await _service.SearchAsync(new ProductQueryParams
            {
                Category = category,
                Page = 1,
                PageSize = Math.Clamp(limit, 1, 12),
                SortBy = "popularity"
            });
        }

        return Ok(new { data = result.Items, suggestedKeywords });
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductResponseDto>> GetById(Guid id)
    {
        var result = await _service.GetByIdAsync(id);

        if (result is null)
            return NotFound();

        return Ok(new { data = result });
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<ProductResponseDto>> GetBySlug(string slug)
    {
        var result = await _service.GetBySlugAsync(slug);

        if (result is null)
            return NotFound();

        return Ok(result);
    }

    private async Task LogNoResultSearchAsync(string? rawQuery, int resultCount, string scope, List<string>? suggestedKeywords = null)
    {
        if (string.IsNullOrWhiteSpace(rawQuery) || resultCount > 0)
            return;

        var searchQuery = ProductSearchHelper.CreateQuery(rawQuery);
        if (string.IsNullOrWhiteSpace(searchQuery.Normalized) || searchQuery.Normalized.Length < 2)
            return;

        var alreadyLoggedRecently = await _context.SearchQueryLogs
            .AnyAsync(x =>
                x.Scope == scope &&
                x.NormalizedQuery == searchQuery.Normalized &&
                x.CreatedAt >= DateTime.UtcNow.AddMinutes(-15));

        if (alreadyLoggedRecently)
            return;

        _context.SearchQueryLogs.Add(new SearchQueryLog
        {
            Query = rawQuery.Trim(),
            NormalizedQuery = searchQuery.Normalized,
            Scope = scope,
            ResultCount = resultCount,
            SuggestedKeywords = string.Join(" | ", suggestedKeywords ?? ProductSearchHelper.SuggestKeywords(searchQuery)),
            SuggestedProductIds = string.Empty,
            IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? string.Empty,
            UserAgent = Request.Headers["User-Agent"].ToString()
        });

        await _context.SaveChangesAsync();
    }
}
