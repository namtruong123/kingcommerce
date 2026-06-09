using System.Globalization;
using System.Text;
using KingCommerce.API.Data;
using KingCommerce.API.DTOs.News;
using KingCommerce.API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Marketing")]
[Route("api/admin/news")]
public class AdminNewsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminNewsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<List<NewsArticleDto>>> GetAll()
    {
        var articles = await _context.NewsArticles
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.SortOrder)
            .ThenByDescending(x => x.PublishedAt ?? x.CreatedAt)
            .ToListAsync();

        return articles.Select(NewsController.ToDto).ToList();
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<NewsArticleDto>> GetById(Guid id)
    {
        var article = await _context.NewsArticles
            .IgnoreQueryFilters()
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);

        if (article is null)
            return NotFound(new { message = "News article not found" });

        return Ok(NewsController.ToDto(article));
    }

    [HttpPost]
    public async Task<ActionResult<NewsArticleDto>> Create(NewsArticleUpsertDto dto)
    {
        var slug = await CreateUniqueSlug(dto.Slug, dto.Title);
        var now = DateTime.UtcNow;
        var article = new NewsArticle
        {
            Title = dto.Title.Trim(),
            Slug = slug,
            Excerpt = dto.Excerpt.Trim(),
            ContentHtml = dto.ContentHtml,
            Category = dto.Category.Trim(),
            Author = string.IsNullOrWhiteSpace(dto.Author) ? "Huy Phat Tech" : dto.Author.Trim(),
            ThumbnailUrl = dto.ThumbnailUrl.Trim(),
            Tags = NewsController.JoinTags(dto.Tags),
            IsPublished = dto.IsPublished,
            IsFeatured = dto.IsFeatured,
            IsHotTopic = dto.IsHotTopic,
            SortOrder = dto.SortOrder,
            PublishedAt = dto.IsPublished ? dto.PublishedAt ?? now : dto.PublishedAt
        };

        _context.NewsArticles.Add(article);
        await _context.SaveChangesAsync();
        return Ok(NewsController.ToDto(article));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<NewsArticleDto>> Update(Guid id, NewsArticleUpsertDto dto)
    {
        var article = await _context.NewsArticles
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);

        if (article is null)
            return NotFound(new { message = "News article not found" });

        var requestedSlug = string.IsNullOrWhiteSpace(dto.Slug) ? GenerateSlug(dto.Title) : GenerateSlug(dto.Slug);
        if (!string.Equals(article.Slug, requestedSlug, StringComparison.OrdinalIgnoreCase))
            article.Slug = await CreateUniqueSlug(requestedSlug, dto.Title, id);

        article.Title = dto.Title.Trim();
        article.Excerpt = dto.Excerpt.Trim();
        article.ContentHtml = dto.ContentHtml;
        article.Category = dto.Category.Trim();
        article.Author = string.IsNullOrWhiteSpace(dto.Author) ? "Huy Phat Tech" : dto.Author.Trim();
        article.ThumbnailUrl = dto.ThumbnailUrl.Trim();
        article.Tags = NewsController.JoinTags(dto.Tags);
        article.IsPublished = dto.IsPublished;
        article.IsFeatured = dto.IsFeatured;
        article.IsHotTopic = dto.IsHotTopic;
        article.SortOrder = dto.SortOrder;
        article.PublishedAt = dto.IsPublished ? dto.PublishedAt ?? article.PublishedAt ?? DateTime.UtcNow : dto.PublishedAt;
        article.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(NewsController.ToDto(article));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var article = await _context.NewsArticles
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);

        if (article is null)
            return NotFound(new { message = "News article not found" });

        article.IsDeleted = true;
        article.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private async Task<string> CreateUniqueSlug(string? slug, string title, Guid? currentId = null)
    {
        var baseSlug = GenerateSlug(string.IsNullOrWhiteSpace(slug) ? title : slug);
        var candidate = baseSlug;
        var index = 2;

        while (await _context.NewsArticles
            .IgnoreQueryFilters()
            .AnyAsync(x => x.Slug == candidate && (!currentId.HasValue || x.Id != currentId.Value)))
        {
            candidate = $"{baseSlug}-{index++}";
        }

        return candidate;
    }

    private static string GenerateSlug(string value)
    {
        var normalized = value.Trim().ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder();
        foreach (var ch in normalized)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(ch);
            if (category == UnicodeCategory.NonSpacingMark)
                continue;

            if (char.IsLetterOrDigit(ch))
                builder.Append(ch);
            else if (builder.Length > 0 && builder[^1] != '-')
                builder.Append('-');
        }

        var slug = builder.ToString().Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? "tin-tuc" : slug;
    }
}
