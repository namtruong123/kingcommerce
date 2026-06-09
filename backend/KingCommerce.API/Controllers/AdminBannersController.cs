using KingCommerce.API.Data;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.DTOs.Admin;
using KingCommerce.API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/banners")]
public class AdminBannersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminBannersController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    [HasPermission("banner.view")]
    public async Task<ActionResult<List<Banner>>> GetAll()
    {
        return await _context.Banners
            .AsNoTracking()
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.SortOrder)
            .ThenByDescending(x => x.CreatedAt)
            .ToListAsync();
    }

    [HttpGet("{id:guid}")]
    [HasPermission("banner.view")]
    public async Task<ActionResult<Banner>> GetById(Guid id)
    {
        var banner = await _context.Banners.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        return banner is null ? NotFound() : Ok(banner);
    }

    [HttpPost]
    [HasPermission("banner.create")]
    public async Task<ActionResult<Banner>> Create(BannerUpsertDto dto)
    {
        var validation = ValidateBanner(dto);
        if (validation is not null)
            return validation;

        var banner = new Banner
        {
            Title = NormalizeOptionalText(dto.Title),
            Subtitle = NormalizeOptionalText(dto.Subtitle),
            Position = NormalizePosition(dto.Position),
            ImageUrl = dto.ImageUrl?.Trim() ?? string.Empty,
            LinkUrl = NormalizeLinkUrl(dto.LinkUrl),
            ButtonText = NormalizeOptionalText(dto.ButtonText),
            SortOrder = dto.SortOrder,
            IsActive = dto.IsActive,
            OpenInNewTab = dto.OpenInNewTab
        };

        _context.Banners.Add(banner);
        await _context.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = banner.Id }, banner);
    }

    [HttpPut("{id:guid}")]
    [HasPermission("banner.update")]
    public async Task<ActionResult<Banner>> Update(Guid id, BannerUpsertDto dto)
    {
        var banner = await _context.Banners.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (banner is null)
            return NotFound();

        var validation = ValidateBanner(dto);
        if (validation is not null)
            return validation;

        banner.Title = NormalizeOptionalText(dto.Title);
        banner.Subtitle = NormalizeOptionalText(dto.Subtitle);
        banner.Position = NormalizePosition(dto.Position);
        banner.ImageUrl = dto.ImageUrl?.Trim() ?? string.Empty;
        banner.LinkUrl = NormalizeLinkUrl(dto.LinkUrl);
        banner.ButtonText = NormalizeOptionalText(dto.ButtonText);
        banner.SortOrder = dto.SortOrder;
        banner.IsActive = dto.IsActive;
        banner.OpenInNewTab = dto.OpenInNewTab;
        banner.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return Ok(banner);
    }

    [HttpDelete("{id:guid}")]
    [HasPermission("banner.delete")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var banner = await _context.Banners.FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
        if (banner is null)
            return NotFound();

        banner.IsDeleted = true;
        banner.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private static string NormalizePosition(string position)
    {
        return string.IsNullOrWhiteSpace(position) ? "homepage-hero" : position.Trim().ToLowerInvariant();
    }

    private static string NormalizeLinkUrl(string? linkUrl)
    {
        return string.IsNullOrWhiteSpace(linkUrl) ? "/" : linkUrl.Trim();
    }

    private static string NormalizeOptionalText(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? string.Empty : value.Replace("\u200B", string.Empty).Trim();
    }

    private ActionResult<Banner>? ValidateBanner(BannerUpsertDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.ImageUrl))
            return BadRequest(new { message = "Ảnh banner là bắt buộc." });

        if ((dto.Title?.Length ?? 0) > 200)
            return BadRequest(new { message = "Tiêu đề banner tối đa 200 ký tự." });

        if ((dto.Subtitle?.Length ?? 0) > 600)
            return BadRequest(new { message = "Mô tả banner tối đa 600 ký tự." });

        if ((dto.ButtonText?.Length ?? 0) > 80)
            return BadRequest(new { message = "Chữ nút CTA tối đa 80 ký tự." });

        if (!IsValidLinkUrl(dto.LinkUrl))
        {
            return BadRequest(new { message = "Link banner không hợp lệ. Hãy dùng link nội bộ như /san-pham hoặc URL đầy đủ https://..." });
        }

        return null;
    }

    private static bool IsValidLinkUrl(string? linkUrl)
    {
        if (string.IsNullOrWhiteSpace(linkUrl))
            return true;

        var value = linkUrl.Trim();
        if (value.StartsWith("/") || value.StartsWith("#") || value.StartsWith("?"))
            return true;

        return Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
               (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }
}
