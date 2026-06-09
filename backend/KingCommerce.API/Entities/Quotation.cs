using System.ComponentModel.DataAnnotations;

namespace KingCommerce.API.Entities;

public class Quotation : BaseEntity
{
    [MaxLength(40)]
    public string QuoteCode { get; set; } = string.Empty;

    [MaxLength(120)]
    public string PublicToken { get; set; } = string.Empty;

    [MaxLength(40)]
    public string Status { get; set; } = "draft";

    [MaxLength(40)]
    public string TemplateType { get; set; } = "retail";

    public string CustomerName { get; set; } = string.Empty;

    public string CustomerPhone { get; set; } = string.Empty;

    public string CustomerEmail { get; set; } = string.Empty;

    public string CompanyName { get; set; } = string.Empty;

    public string TaxCode { get; set; } = string.Empty;

    public string BillingAddress { get; set; } = string.Empty;

    public string ShippingAddress { get; set; } = string.Empty;

    public string Note { get; set; } = string.Empty;

    public decimal SubTotal { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal VatPercent { get; set; } = 10;

    public decimal VatAmount { get; set; }

    public decimal ShippingFee { get; set; }

    public decimal TotalAmount { get; set; }

    public DateTime ValidUntil { get; set; } = DateTime.UtcNow.AddDays(7);

    public DateTime? SentAt { get; set; }

    public DateTime? ViewedAt { get; set; }

    public int ViewCount { get; set; }

    public DateTime? ApprovedAt { get; set; }

    public Guid? ConvertedOrderId { get; set; }

    public Order? ConvertedOrder { get; set; }

    public ICollection<QuotationItem> Items { get; set; } = new List<QuotationItem>();
}
