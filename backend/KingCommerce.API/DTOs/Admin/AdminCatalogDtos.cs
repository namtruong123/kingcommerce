namespace KingCommerce.API.DTOs.Admin;

public class CategoryUpsertDto
{
    public string Name { get; set; } = string.Empty;

    public string? Slug { get; set; }
}

public class BrandUpsertDto
{
    public string Name { get; set; } = string.Empty;

    public string? Slug { get; set; }

    public string Logo { get; set; } = string.Empty;
}

public class ProductUpsertDto
{
    public string Name { get; set; } = string.Empty;

    public string? Slug { get; set; }

    public string ProductCode { get; set; } = string.Empty;

    public string Specs { get; set; } = string.Empty;

    public string Image { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public decimal? OriginalPrice { get; set; }

    public decimal? Rating { get; set; }

    public int ReviewCount { get; set; }

    public int SoldCount { get; set; }

    public string Badge { get; set; } = string.Empty;

    public int Stock { get; set; }

    public string Status { get; set; } = "active";

    public string Description { get; set; } = string.Empty;

    public Guid CategoryId { get; set; }

    public Guid BrandId { get; set; }

    public List<string> GalleryImages { get; set; } = new();
}

public class BannerUpsertDto
{
    public string Title { get; set; } = string.Empty;

    public string Subtitle { get; set; } = string.Empty;

    public string Position { get; set; } = "homepage";

    public string ImageUrl { get; set; } = string.Empty;

    public string LinkUrl { get; set; } = string.Empty;

    public string ButtonText { get; set; } = string.Empty;

    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;

    public bool OpenInNewTab { get; set; }
}

public class HomepageSectionUpsertDto
{
    public string Key { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public string PayloadJson { get; set; } = "{}";

    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;
}

public class RolePermissionUpdateDto
{
    public List<Guid> PermissionIds { get; set; } = new();
}

public class AdminRoleUpsertDto
{
    public string Name { get; set; } = string.Empty;

    public List<Guid> PermissionIds { get; set; } = new();
}

public class AdminStaffUserDto
{
    public Guid Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public bool IsActive { get; set; }

    public Guid RoleId { get; set; }

    public string RoleName { get; set; } = string.Empty;

    public List<string> Permissions { get; set; } = new();

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }
}

public class AdminStaffUserUpsertDto
{
    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public Guid RoleId { get; set; }

    public bool IsActive { get; set; } = true;

    public string? Password { get; set; }
}

public class AdminStaffPasswordDto
{
    public string Password { get; set; } = string.Empty;
}

public class AdminDiscountApplyDto
{
    public string Scope { get; set; } = "product";

    public decimal Percent { get; set; }

    public Guid? CampaignId { get; set; }

    public string Reason { get; set; } = "Manual discount";

    public string CampaignName { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string LandingPageUrl { get; set; } = string.Empty;

    public string VoucherCode { get; set; } = string.Empty;

    public DateTime? StartDate { get; set; }

    public DateTime? EndDate { get; set; }

    public bool IsFlashSale { get; set; }

    public int MinQuantity { get; set; }

    public bool VipOnly { get; set; }

    public bool CreateCampaign { get; set; }

    public List<Guid> CategoryIds { get; set; } = new();

    public List<Guid> ProductIds { get; set; } = new();

    public List<Guid> VariantIds { get; set; } = new();

    public List<Guid> BrandIds { get; set; } = new();

    public string Badge { get; set; } = string.Empty;
}

public class AdminDiscountApplyResultDto
{
    public int ProductCount { get; set; }

    public int VariantCount { get; set; }

    public Guid? CampaignId { get; set; }
}

public class AdminMarketingCampaignDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string LandingPageUrl { get; set; } = string.Empty;
    public string VoucherCode { get; set; } = string.Empty;
    public string Scope { get; set; } = "product";
    public decimal DiscountPercent { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public bool IsFlashSale { get; set; }
    public bool IsActive { get; set; }
    public int MinQuantity { get; set; }
    public bool VipOnly { get; set; }
    public string Badge { get; set; } = string.Empty;
    public List<Guid> ProductIds { get; set; } = new();
    public List<Guid> CategoryIds { get; set; } = new();
    public List<Guid> BrandIds { get; set; } = new();
    public List<Guid> VariantIds { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class AdminMarketingCampaignUpsertDto
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string LandingPageUrl { get; set; } = string.Empty;
    public string VoucherCode { get; set; } = string.Empty;
    public string Scope { get; set; } = "product";
    public decimal DiscountPercent { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public bool IsFlashSale { get; set; }
    public bool IsActive { get; set; } = true;
    public int MinQuantity { get; set; }
    public bool VipOnly { get; set; }
    public string Badge { get; set; } = string.Empty;
    public List<Guid> ProductIds { get; set; } = new();
    public List<Guid> CategoryIds { get; set; } = new();
    public List<Guid> BrandIds { get; set; } = new();
    public List<Guid> VariantIds { get; set; } = new();
}

public class AdminMarketingCampaignEmailDto
{
    public List<string> Emails { get; set; } = new();
    public bool IncludeRecentCustomers { get; set; }
    public int RecentCustomerLimit { get; set; } = 100;
    public string Subject { get; set; } = string.Empty;
    public string PreviewText { get; set; } = string.Empty;
}

public class AdminMarketingCampaignEmailResultDto
{
    public int RecipientCount { get; set; }
    public int SentCount { get; set; }
    public int SkippedCount { get; set; }
    public int FailedCount { get; set; }
    public List<string> FailedEmails { get; set; } = new();
    public string Message { get; set; } = string.Empty;
}

public class AdminPriceChangeHistoryDto
{
    public Guid Id { get; set; }
    public Guid ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public Guid? CampaignId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string VariantName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public decimal OldPrice { get; set; }
    public decimal NewPrice { get; set; }
    public decimal? OldOriginalPrice { get; set; }
    public decimal? NewOriginalPrice { get; set; }
    public string OldBadge { get; set; } = string.Empty;
    public string NewBadge { get; set; } = string.Empty;
    public decimal DiscountPercent { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string ChangedBy { get; set; } = string.Empty;
    public DateTime ChangedAt { get; set; }
    public DateTime? RolledBackAt { get; set; }
    public bool IsRollback { get; set; }
    public Guid? RolledBackFromId { get; set; }
    public string CampaignName { get; set; } = string.Empty;
}
