namespace KingCommerce.API.Entities;

public class PriceChangeHistory : BaseEntity
{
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

    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

    public DateTime? RolledBackAt { get; set; }

    public bool IsRollback { get; set; }

    public Guid? RolledBackFromId { get; set; }
}
