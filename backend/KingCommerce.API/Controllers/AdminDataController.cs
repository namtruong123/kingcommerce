using System.Text.Json;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize(Roles = "SuperAdmin,Admin,Director")]
[Route("api/admin/data")]
public class AdminDataController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminDataController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet("backup")]
    public async Task<IActionResult> Backup([FromQuery] bool includeOrders = false)
    {
        var data = new DataBackupDto
        {
            ExportedAt = DateTime.UtcNow,
            Categories = await _context.Categories.AsNoTracking().Where(x => !x.IsDeleted).Select(x => new BackupCategoryDto(x.Id, x.Name, x.Slug, x.ParentId)).ToListAsync(),
            Brands = await _context.Brands.AsNoTracking().Where(x => !x.IsDeleted).Select(x => new BackupBrandDto(x.Id, x.Name, x.Slug, x.Logo)).ToListAsync(),
            Products = await _context.Products
                .AsNoTracking()
                .Where(x => !x.IsDeleted)
                .Select(x => new BackupProductDto(
                    x.Id,
                    x.ProductCode,
                    x.Name,
                    x.Slug,
                    x.CategoryId,
                    x.BrandId,
                    x.Price,
                    x.OriginalPrice,
                    x.Stock,
                    x.Status,
                    x.Thumbnail,
                    x.ShortDescription,
                    x.Description))
                .ToListAsync(),
            Orders = includeOrders
                ? await _context.Orders.AsNoTracking().Where(x => !x.IsDeleted).Select(x => new BackupOrderDto(x.Id, x.OrderCode, x.CustomerName, x.CustomerPhone, x.TotalAmount, x.Status.ToString(), x.CreatedAt)).ToListAsync()
                : new List<BackupOrderDto>()
        };

        var bytes = JsonSerializer.SerializeToUtf8Bytes(data, new JsonSerializerOptions { WriteIndented = true });
        return File(bytes, "application/json", $"huy-phat-backup-{DateTime.UtcNow:yyyyMMdd-HHmm}.json");
    }

    [HttpPost("restore")]
    [RequestSizeLimit(25_000_000)]
    public async Task<ActionResult<DataRestoreResultDto>> Restore(IFormFile? file, [FromQuery] bool dryRun = true)
    {
        if (file is null || file.Length == 0)
            return BadRequest("Vui lòng chọn file backup JSON.");

        await using var stream = file.OpenReadStream();
        var backup = await JsonSerializer.DeserializeAsync<DataBackupDto>(stream, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        if (backup is null)
            return BadRequest("File backup không hợp lệ.");

        var result = new DataRestoreResultDto();

        foreach (var category in backup.Categories)
        {
            if (string.IsNullOrWhiteSpace(category.Name)) continue;
            var slug = SlugHelper.Create(string.IsNullOrWhiteSpace(category.Slug) ? category.Name : category.Slug);
            var existing = await _context.Categories.FirstOrDefaultAsync(x => x.Slug == slug);
            if (existing is null)
            {
                result.CategoriesCreated++;
                if (!dryRun) _context.Categories.Add(new Category { Name = category.Name.Trim(), Slug = slug, ParentId = category.ParentId });
            }
            else
            {
                result.CategoriesUpdated++;
                if (!dryRun)
                {
                    existing.Name = category.Name.Trim();
                    existing.ParentId = category.ParentId;
                    existing.IsDeleted = false;
                }
            }
        }

        foreach (var brand in backup.Brands)
        {
            if (string.IsNullOrWhiteSpace(brand.Name)) continue;
            var slug = SlugHelper.Create(string.IsNullOrWhiteSpace(brand.Slug) ? brand.Name : brand.Slug);
            var existing = await _context.Brands.FirstOrDefaultAsync(x => x.Slug == slug);
            if (existing is null)
            {
                result.BrandsCreated++;
                if (!dryRun) _context.Brands.Add(new Brand { Name = brand.Name.Trim(), Slug = slug, Logo = brand.Logo ?? string.Empty });
            }
            else
            {
                result.BrandsUpdated++;
                if (!dryRun)
                {
                    existing.Name = brand.Name.Trim();
                    existing.Logo = brand.Logo ?? string.Empty;
                    existing.IsDeleted = false;
                }
            }
        }

        if (!dryRun)
            await _context.SaveChangesAsync();

        result.DryRun = dryRun;
        return Ok(result);
    }

    public sealed class DataBackupDto
    {
        public DateTime ExportedAt { get; set; }
        public List<BackupCategoryDto> Categories { get; set; } = new();
        public List<BackupBrandDto> Brands { get; set; } = new();
        public List<BackupProductDto> Products { get; set; } = new();
        public List<BackupOrderDto> Orders { get; set; } = new();
    }

    public sealed record BackupCategoryDto(Guid Id, string Name, string Slug, Guid? ParentId);
    public sealed record BackupBrandDto(Guid Id, string Name, string Slug, string? Logo);
    public sealed record BackupProductDto(Guid Id, string ProductCode, string Name, string Slug, Guid CategoryId, Guid BrandId, decimal Price, decimal? OriginalPrice, int Stock, string Status, string Thumbnail, string ShortDescription, string Description);
    public sealed record BackupOrderDto(Guid Id, string OrderCode, string CustomerName, string CustomerPhone, decimal TotalAmount, string Status, DateTime CreatedAt);

    public sealed class DataRestoreResultDto
    {
        public bool DryRun { get; set; }
        public int CategoriesCreated { get; set; }
        public int CategoriesUpdated { get; set; }
        public int BrandsCreated { get; set; }
        public int BrandsUpdated { get; set; }
    }
}
