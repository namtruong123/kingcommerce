namespace KingCommerce.API.Entities;

public class MarketingCampaign : BaseEntity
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

    public string ProductIds { get; set; } = string.Empty;

    public string CategoryIds { get; set; } = string.Empty;

    public string BrandIds { get; set; } = string.Empty;

    public string VariantIds { get; set; } = string.Empty;
}
