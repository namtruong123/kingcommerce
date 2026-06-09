using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Admin;
using KingCommerce.API.Entities;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Net.Mail;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/marketing")]
public class AdminMarketingController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly EmailService _emailService;

    public AdminMarketingController(ApplicationDbContext context, EmailService emailService)
    {
        _context = context;
        _emailService = emailService;
    }

    [HttpGet("campaigns")]
    public async Task<ActionResult<List<AdminMarketingCampaignDto>>> GetCampaigns()
    {
        var campaigns = await _context.MarketingCampaigns
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return campaigns.Select(ToCampaignDto).ToList();
    }

    [HttpPost("campaigns")]
    public async Task<ActionResult<AdminMarketingCampaignDto>> CreateCampaign(AdminMarketingCampaignUpsertDto dto)
    {
        var validation = ValidateCampaign(dto);
        if (validation is not null)
            return BadRequest(validation);

        var campaign = new MarketingCampaign
        {
            Id = Guid.NewGuid(),
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            LandingPageUrl = dto.LandingPageUrl?.Trim() ?? string.Empty,
            VoucherCode = dto.VoucherCode?.Trim() ?? string.Empty,
            Scope = NormalizeScope(dto.Scope),
            DiscountPercent = dto.DiscountPercent,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            IsFlashSale = dto.IsFlashSale,
            IsActive = dto.IsActive,
            MinQuantity = Math.Max(0, dto.MinQuantity),
            VipOnly = dto.VipOnly,
            Badge = dto.Badge?.Trim() ?? string.Empty,
            ProductIds = JoinIds(dto.ProductIds),
            CategoryIds = JoinIds(dto.CategoryIds),
            BrandIds = JoinIds(dto.BrandIds),
            VariantIds = JoinIds(dto.VariantIds)
        };

        _context.MarketingCampaigns.Add(campaign);
        await _context.SaveChangesAsync();

        return Ok(ToCampaignDto(campaign));
    }

    [HttpPut("campaigns/{id:guid}")]
    public async Task<ActionResult<AdminMarketingCampaignDto>> UpdateCampaign(Guid id, AdminMarketingCampaignUpsertDto dto)
    {
        var campaign = await _context.MarketingCampaigns.FirstOrDefaultAsync(x => x.Id == id);
        if (campaign is null)
            return NotFound();

        var validation = ValidateCampaign(dto);
        if (validation is not null)
            return BadRequest(validation);

        campaign.Name = dto.Name.Trim();
        campaign.Description = dto.Description?.Trim() ?? string.Empty;
        campaign.LandingPageUrl = dto.LandingPageUrl?.Trim() ?? string.Empty;
        campaign.VoucherCode = dto.VoucherCode?.Trim() ?? string.Empty;
        campaign.Scope = NormalizeScope(dto.Scope);
        campaign.DiscountPercent = dto.DiscountPercent;
        campaign.StartDate = dto.StartDate;
        campaign.EndDate = dto.EndDate;
        campaign.IsFlashSale = dto.IsFlashSale;
        campaign.IsActive = dto.IsActive;
        campaign.MinQuantity = Math.Max(0, dto.MinQuantity);
        campaign.VipOnly = dto.VipOnly;
        campaign.Badge = dto.Badge?.Trim() ?? string.Empty;
        campaign.ProductIds = JoinIds(dto.ProductIds);
        campaign.CategoryIds = JoinIds(dto.CategoryIds);
        campaign.BrandIds = JoinIds(dto.BrandIds);
        campaign.VariantIds = JoinIds(dto.VariantIds);
        campaign.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(ToCampaignDto(campaign));
    }

    [HttpDelete("campaigns/{id:guid}")]
    public async Task<IActionResult> DeleteCampaign(Guid id)
    {
        var campaign = await _context.MarketingCampaigns.FirstOrDefaultAsync(x => x.Id == id);
        if (campaign is null)
            return NotFound();

        campaign.IsDeleted = true;
        campaign.IsActive = false;
        campaign.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    [HttpGet("price-history")]
    public async Task<ActionResult<List<AdminPriceChangeHistoryDto>>> GetPriceHistory()
    {
        var campaignNames = await _context.MarketingCampaigns
            .IgnoreQueryFilters()
            .ToDictionaryAsync(x => x.Id, x => x.Name);

        var histories = await _context.PriceChangeHistories
            .OrderByDescending(x => x.ChangedAt)
            .Take(300)
            .ToListAsync();

        return histories.Select(history => ToHistoryDto(history, campaignNames)).ToList();
    }

    [HttpPost("price-history/{id:guid}/rollback")]
    public async Task<ActionResult<AdminPriceChangeHistoryDto>> RollbackPriceChange(Guid id)
    {
        var history = await _context.PriceChangeHistories.FirstOrDefaultAsync(x => x.Id == id);
        if (history is null)
            return NotFound();

        if (history.RolledBackAt.HasValue)
            return BadRequest("Lần thay đổi giá này đã được rollback trước đó.");

        var product = await _context.Products
            .Include(x => x.ProductVariants)
            .FirstOrDefaultAsync(x => x.Id == history.ProductId);

        if (product is null)
            return BadRequest("Không tìm thấy sản phẩm cần rollback.");

        var variant = history.ProductVariantId.HasValue
            ? product.ProductVariants.FirstOrDefault(x => x.Id == history.ProductVariantId.Value)
            : product.ProductVariants.FirstOrDefault(x => x.IsDefault) ?? product.ProductVariants.FirstOrDefault();

        if (variant is null)
            return BadRequest("Không tìm thấy phân loại sản phẩm cần rollback.");

        var rollback = CreateRollbackHistory(history, product, variant);

        variant.Price = history.OldPrice;
        variant.OriginalPrice = history.OldOriginalPrice;
        variant.UpdatedAt = DateTime.UtcNow;
        product.Badge = history.OldBadge;
        product.UpdatedAt = DateTime.UtcNow;
        SyncProductPrice(product);

        history.RolledBackAt = DateTime.UtcNow;
        history.UpdatedAt = DateTime.UtcNow;
        _context.PriceChangeHistories.Add(rollback);
        await _context.SaveChangesAsync();

        var campaignNames = await _context.MarketingCampaigns
            .IgnoreQueryFilters()
            .ToDictionaryAsync(x => x.Id, x => x.Name);

        return Ok(ToHistoryDto(rollback, campaignNames));
    }

    [HttpPost("campaigns/{id:guid}/rollback")]
    public async Task<ActionResult<object>> RollbackCampaign(Guid id)
    {
        var histories = await _context.PriceChangeHistories
            .Where(x => x.CampaignId == id && !x.RolledBackAt.HasValue && !x.IsRollback)
            .OrderByDescending(x => x.ChangedAt)
            .ToListAsync();

        if (!histories.Any())
            return BadRequest("Chiến dịch này chưa có lịch sử giá cần rollback.");

        var products = await _context.Products
            .Include(x => x.ProductVariants)
            .Where(x => histories.Select(h => h.ProductId).Contains(x.Id))
            .ToListAsync();

        var productMap = products.ToDictionary(x => x.Id);
        var rolledBackCount = 0;

        foreach (var history in histories)
        {
            if (!productMap.TryGetValue(history.ProductId, out var product))
                continue;

            var variant = history.ProductVariantId.HasValue
                ? product.ProductVariants.FirstOrDefault(x => x.Id == history.ProductVariantId.Value)
                : product.ProductVariants.FirstOrDefault(x => x.IsDefault) ?? product.ProductVariants.FirstOrDefault();

            if (variant is null)
                continue;

            variant.Price = history.OldPrice;
            variant.OriginalPrice = history.OldOriginalPrice;
            variant.UpdatedAt = DateTime.UtcNow;
            product.Badge = history.OldBadge;
            product.UpdatedAt = DateTime.UtcNow;
            SyncProductPrice(product);

            history.RolledBackAt = DateTime.UtcNow;
            history.UpdatedAt = DateTime.UtcNow;
            _context.PriceChangeHistories.Add(CreateRollbackHistory(history, product, variant));
            rolledBackCount++;
        }

        await _context.SaveChangesAsync();

        return Ok(new { rolledBackCount });
    }

    [HttpPost("campaigns/{id:guid}/email")]
    public async Task<ActionResult<AdminMarketingCampaignEmailResultDto>> SendCampaignEmail(Guid id, AdminMarketingCampaignEmailDto dto)
    {
        var campaign = await _context.MarketingCampaigns.FirstOrDefaultAsync(x => x.Id == id);
        if (campaign is null)
            return NotFound();

        var recipients = await ResolveMarketingRecipientsAsync(dto);
        if (recipients.Count == 0)
            return BadRequest("Vui lòng nhập ít nhất một email hợp lệ hoặc chọn gửi cho khách hàng đã từng đặt hàng.");

        var products = await ResolveCampaignProductsAsync(campaign);
        var subject = string.IsNullOrWhiteSpace(dto.Subject)
            ? BuildMarketingSubject(campaign)
            : dto.Subject.Trim();
        var previewText = string.IsNullOrWhiteSpace(dto.PreviewText)
            ? "Ưu đãi mới từ Huy Phát Electronics đang chờ bạn khám phá."
            : dto.PreviewText.Trim();

        var result = new AdminMarketingCampaignEmailResultDto
        {
            RecipientCount = recipients.Count
        };

        foreach (var email in recipients)
        {
            var sendResult = await _emailService.SendMarketingCampaignAsync(email, campaign, products, subject, previewText);
            if (sendResult.Success)
            {
                result.SentCount++;
            }
            else if (sendResult.Status.Equals("skipped", StringComparison.OrdinalIgnoreCase))
            {
                result.SkippedCount++;
            }
            else
            {
                result.FailedCount++;
                if (result.FailedEmails.Count < 20)
                    result.FailedEmails.Add(email);
            }
        }

        result.Message = result.FailedCount == 0
            ? $"Đã gửi email marketing cho {result.SentCount} khách hàng."
            : $"Đã gửi {result.SentCount}/{result.RecipientCount} email. Có {result.FailedCount} email lỗi, vui lòng kiểm tra cấu hình SMTP hoặc địa chỉ nhận.";

        return Ok(result);
    }

    private async Task<List<string>> ResolveMarketingRecipientsAsync(AdminMarketingCampaignEmailDto dto)
    {
        var recipients = new List<string>();
        recipients.AddRange(dto.Emails.SelectMany(SplitEmails));

        if (dto.IncludeRecentCustomers)
        {
            var limit = Math.Clamp(dto.RecentCustomerLimit <= 0 ? 100 : dto.RecentCustomerLimit, 1, 500);
            var recentEmails = await _context.Orders
                .Where(x => !string.IsNullOrWhiteSpace(x.CustomerEmail))
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => x.CustomerEmail)
                .Take(limit * 3)
                .ToListAsync();

            recipients.AddRange(recentEmails);
        }

        return recipients
            .Select(NormalizeEmail)
            .Where(email => email is not null)
            .Cast<string>()
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(500)
            .ToList();
    }

    private async Task<List<Product>> ResolveCampaignProductsAsync(MarketingCampaign campaign)
    {
        var productIds = ParseIds(campaign.ProductIds);
        var categoryIds = ParseIds(campaign.CategoryIds);
        var brandIds = ParseIds(campaign.BrandIds);
        var variantIds = ParseIds(campaign.VariantIds);

        var query = _context.Products
            .Include(x => x.ProductVariants)
            .Where(x => x.Status == "active");

        query = campaign.Scope switch
        {
            "category" when categoryIds.Count > 0 => query.Where(x => categoryIds.Contains(x.CategoryId)),
            "brand" when brandIds.Count > 0 => query.Where(x => brandIds.Contains(x.BrandId)),
            "variant" when variantIds.Count > 0 => query.Where(x => x.ProductVariants.Any(v => variantIds.Contains(v.Id))),
            _ when productIds.Count > 0 => query.Where(x => productIds.Contains(x.Id)),
            _ => query
        };

        return await query
            .OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt)
            .ThenBy(x => x.Name)
            .Take(6)
            .ToListAsync();
    }

    private static IEnumerable<string> SplitEmails(string value)
    {
        return (value ?? string.Empty)
            .Split(new[] { ',', ';', '\n', '\r', '\t', ' ' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    private static string? NormalizeEmail(string value)
    {
        var email = (value ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email))
            return null;

        try
        {
            var address = new MailAddress(email);
            return address.Address.Equals(email, StringComparison.OrdinalIgnoreCase) ? email : null;
        }
        catch
        {
            return null;
        }
    }

    private static string BuildMarketingSubject(MarketingCampaign campaign)
    {
        var prefix = campaign.IsFlashSale ? "Flash sale" : "Ưu đãi";
        return $"{prefix} {campaign.Name} - giảm {campaign.DiscountPercent:0}% tại Huy Phát Electronics";
    }

    private PriceChangeHistory CreateRollbackHistory(PriceChangeHistory source, Product product, ProductVariant variant)
    {
        return new PriceChangeHistory
        {
            Id = Guid.NewGuid(),
            ProductId = product.Id,
            ProductVariantId = variant.Id,
            CampaignId = source.CampaignId,
            ProductName = product.Name,
            VariantName = variant.Name,
            Sku = variant.Sku,
            OldPrice = variant.Price,
            NewPrice = source.OldPrice,
            OldOriginalPrice = variant.OriginalPrice,
            NewOriginalPrice = source.OldOriginalPrice,
            OldBadge = product.Badge,
            NewBadge = source.OldBadge,
            DiscountPercent = 0,
            Reason = $"Rollback: {source.Reason}",
            ChangedBy = User.Identity?.Name ?? User.FindFirst("email")?.Value ?? "Admin",
            ChangedAt = DateTime.UtcNow,
            IsRollback = true,
            RolledBackFromId = source.Id
        };
    }

    private static void SyncProductPrice(Product product)
    {
        var defaultVariant = product.ProductVariants.FirstOrDefault(x => x.IsDefault)
            ?? product.ProductVariants.OrderBy(x => x.CreatedAt).FirstOrDefault();

        if (defaultVariant is null)
            return;

        product.Price = defaultVariant.Price;
        product.OriginalPrice = defaultVariant.OriginalPrice;
    }

    private static string? ValidateCampaign(AdminMarketingCampaignUpsertDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return "Tên chiến dịch không được để trống.";

        if (dto.DiscountPercent <= 0 || dto.DiscountPercent >= 100)
            return "Phần trăm giảm phải lớn hơn 0 và nhỏ hơn 100.";

        if (dto.EndDate <= dto.StartDate)
            return "Thời gian kết thúc phải sau thời gian bắt đầu.";

        return null;
    }

    private static AdminMarketingCampaignDto ToCampaignDto(MarketingCampaign campaign)
    {
        return new AdminMarketingCampaignDto
        {
            Id = campaign.Id,
            Name = campaign.Name,
            Description = campaign.Description,
            LandingPageUrl = campaign.LandingPageUrl,
            VoucherCode = campaign.VoucherCode,
            Scope = campaign.Scope,
            DiscountPercent = campaign.DiscountPercent,
            StartDate = campaign.StartDate,
            EndDate = campaign.EndDate,
            IsFlashSale = campaign.IsFlashSale,
            IsActive = campaign.IsActive,
            MinQuantity = campaign.MinQuantity,
            VipOnly = campaign.VipOnly,
            Badge = campaign.Badge,
            ProductIds = ParseIds(campaign.ProductIds),
            CategoryIds = ParseIds(campaign.CategoryIds),
            BrandIds = ParseIds(campaign.BrandIds),
            VariantIds = ParseIds(campaign.VariantIds),
            CreatedAt = campaign.CreatedAt,
            UpdatedAt = campaign.UpdatedAt
        };
    }

    private static AdminPriceChangeHistoryDto ToHistoryDto(PriceChangeHistory history, Dictionary<Guid, string> campaignNames)
    {
        return new AdminPriceChangeHistoryDto
        {
            Id = history.Id,
            ProductId = history.ProductId,
            ProductVariantId = history.ProductVariantId,
            CampaignId = history.CampaignId,
            ProductName = history.ProductName,
            VariantName = history.VariantName,
            Sku = history.Sku,
            OldPrice = history.OldPrice,
            NewPrice = history.NewPrice,
            OldOriginalPrice = history.OldOriginalPrice,
            NewOriginalPrice = history.NewOriginalPrice,
            OldBadge = history.OldBadge,
            NewBadge = history.NewBadge,
            DiscountPercent = history.DiscountPercent,
            Reason = history.Reason,
            ChangedBy = history.ChangedBy,
            ChangedAt = history.ChangedAt,
            RolledBackAt = history.RolledBackAt,
            IsRollback = history.IsRollback,
            RolledBackFromId = history.RolledBackFromId,
            CampaignName = history.CampaignId.HasValue && campaignNames.TryGetValue(history.CampaignId.Value, out var name)
                ? name
                : string.Empty
        };
    }

    private static string NormalizeScope(string? scope)
    {
        var normalized = (scope ?? "product").Trim().ToLowerInvariant();
        return normalized is "category" or "brand" or "variant" ? normalized : "product";
    }

    private static string JoinIds(IEnumerable<Guid> ids)
    {
        return string.Join(",", ids.Where(id => id != Guid.Empty).Distinct());
    }

    private static List<Guid> ParseIds(string value)
    {
        return (value ?? string.Empty)
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(item => Guid.TryParse(item, out var id) ? id : Guid.Empty)
            .Where(id => id != Guid.Empty)
            .ToList();
    }
}
