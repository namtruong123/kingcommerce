using KingCommerce.API.Data;
using KingCommerce.API.DTOs.News;
using KingCommerce.API.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/news")]
public class NewsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public NewsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetPublished(
        [FromQuery] string? category = null,
        [FromQuery] bool? featured = null,
        [FromQuery] bool? hotTopic = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _context.NewsArticles
            .AsNoTracking()
            .Where(x => x.IsPublished);

        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(x => x.Category == category);

        if (featured.HasValue)
            query = query.Where(x => x.IsFeatured == featured.Value);

        if (hotTopic.HasValue)
            query = query.Where(x => x.IsHotTopic == hotTopic.Value);

        var totalItems = await query.CountAsync();
        var articles = await query
            .OrderBy(x => x.SortOrder)
            .ThenByDescending(x => x.PublishedAt ?? x.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
        var items = articles.Select(ToDto).ToList();

        return Ok(new
        {
            data = items,
            totalCount = totalItems,
            pageNumber = page,
            pageSize,
            pageCount = (int)Math.Ceiling(totalItems / (double)pageSize)
        });
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<NewsArticleDto>> GetBySlug(string slug)
    {
        var article = await _context.NewsArticles
            .FirstOrDefaultAsync(x => x.Slug == slug && x.IsPublished);

        if (article is null)
            return NotFound(new { message = "News article not found" });

        article.ViewCount++;
        await _context.SaveChangesAsync();

        return Ok(ToDto(article));
    }

    internal static NewsArticleDto ToDto(NewsArticle article)
    {
        return new NewsArticleDto
        {
            Id = article.Id,
            Title = article.Title,
            Slug = article.Slug,
            Excerpt = article.Excerpt,
            ContentHtml = article.ContentHtml,
            Category = article.Category,
            Author = article.Author,
            ThumbnailUrl = article.ThumbnailUrl,
            Tags = SplitTags(article.Tags),
            IsPublished = article.IsPublished,
            IsFeatured = article.IsFeatured,
            IsHotTopic = article.IsHotTopic,
            ViewCount = article.ViewCount,
            SortOrder = article.SortOrder,
            PublishedAt = article.PublishedAt,
            CreatedAt = article.CreatedAt,
            UpdatedAt = article.UpdatedAt
        };
    }

    internal static string JoinTags(IEnumerable<string> tags)
    {
        return string.Join(",", tags.Select(x => x.Trim()).Where(x => !string.IsNullOrWhiteSpace(x)).Distinct(StringComparer.OrdinalIgnoreCase));
    }

    private static string[] SplitTags(string tags)
    {
        return tags.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }
}
