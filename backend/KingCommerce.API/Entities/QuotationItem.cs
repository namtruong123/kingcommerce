namespace KingCommerce.API.Entities;

public class QuotationItem : BaseEntity
{
    public Guid QuotationId { get; set; }

    public Quotation Quotation { get; set; } = null!;

    public Guid? ProductId { get; set; }

    public Product? Product { get; set; }

    public Guid? ProductVariantId { get; set; }

    public ProductVariant? ProductVariant { get; set; }

    public string ProductName { get; set; } = string.Empty;

    public string ProductCode { get; set; } = string.Empty;

    public string Thumbnail { get; set; } = string.Empty;

    public int Quantity { get; set; } = 1;

    public decimal UnitPrice { get; set; }

    public decimal DiscountPercent { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal LineTotal { get; set; }

    public string Note { get; set; } = string.Empty;
}
