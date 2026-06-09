using System.ComponentModel.DataAnnotations;

namespace KingCommerce.API.Entities;

public class Product : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    [MaxLength(100)]
    public string ProductCode { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public decimal? OriginalPrice { get; set; }

    public string ShortDescription { get; set; } = string.Empty;

    public string Specs { get; set; } = string.Empty;

    public decimal? Rating { get; set; }

    public int ReviewCount { get; set; }

    public int SoldCount { get; set; }

    [MaxLength(100)]
    public string Badge { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Status { get; set; } = "active";

    public int Stock { get; set; }

    [Timestamp]
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public string Thumbnail { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string OverviewHtml { get; set; } = string.Empty;

    public string OverviewJson { get; set; } = string.Empty;

    public Guid CategoryId { get; set; }

    public Category Category { get; set; } = null!;

    public Guid BrandId { get; set; }

    public Brand Brand { get; set; } = null!;

    public ICollection<ProductImage> ProductImages { get; set; }
        = new List<ProductImage>();

    public ICollection<ProductVariant> ProductVariants { get; set; }
        = new List<ProductVariant>();

    public ICollection<ProductAttributeValue> ProductAttributeValues { get; set; }
        = new List<ProductAttributeValue>();

    public ICollection<ProductOption> ProductOptions { get; set; }
        = new List<ProductOption>();

    public ICollection<ProductSpecification> Specifications { get; set; }
        = new List<ProductSpecification>();
}
