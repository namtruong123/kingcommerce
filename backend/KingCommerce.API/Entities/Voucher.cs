using KingCommerce.API.Enums;

namespace KingCommerce.API.Entities;

public class Voucher : BaseEntity
{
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

    public string ApplicableCategoryIds { get; set; } = string.Empty;

    public string ApplicableProductIds { get; set; } = string.Empty;

    public string ApplicableBrandIds { get; set; } = string.Empty;

    public string ApplicableVariantIds { get; set; } = string.Empty;

    public string PromotionMode { get; set; } = "discount";

    public string ComboProductIds { get; set; } = string.Empty;

    public decimal? ComboPrice { get; set; }

    public int BuyQuantity { get; set; }

    public int GetQuantity { get; set; }

    public string GiftProductIds { get; set; } = string.Empty;
}
