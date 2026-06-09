using KingCommerce.API.Enums;

namespace KingCommerce.API.DTOs.Voucher;

public class VoucherDto
{
    public Guid Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public decimal DiscountValue { get; set; }

    public VoucherType Type { get; set; } = VoucherType.Percentage;

    public decimal? MaxDiscountAmount { get; set; }

    public decimal? MinOrderAmount { get; set; }

    public int UsageLimit { get; set; }

    public int UsedCount { get; set; }

    public DateTime StartDate { get; set; }

    public DateTime EndDate { get; set; }

    public bool IsActive { get; set; }

    public List<Guid> ApplicableCategoryIds { get; set; } = new();

    public List<Guid> ApplicableProductIds { get; set; } = new();

    public List<Guid> ApplicableBrandIds { get; set; } = new();

    public List<Guid> ApplicableVariantIds { get; set; } = new();

    public string PromotionMode { get; set; } = "discount";

    public List<Guid> ComboProductIds { get; set; } = new();

    public decimal? ComboPrice { get; set; }

    public int BuyQuantity { get; set; }

    public int GetQuantity { get; set; }

    public List<Guid> GiftProductIds { get; set; } = new();

    public int RemainingUsage => UsageLimit - UsedCount;
}
