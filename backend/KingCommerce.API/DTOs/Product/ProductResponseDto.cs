namespace KingCommerce.API.DTOs.Product;

public class ProductResponseDto
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string ProductCode { get; set; } = string.Empty;

    public string Brand { get; set; } = string.Empty;

    public string BrandSlug { get; set; } = string.Empty;

    public Guid BrandId { get; set; }

    public string Category { get; set; } = string.Empty;

    public string CategorySlug { get; set; } = string.Empty;

    public Guid CategoryId { get; set; }

    public string ShortDescription { get; set; } = string.Empty;

    public string Specs { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string OverviewHtml { get; set; } = string.Empty;

    public string OverviewJson { get; set; } = string.Empty;

    public string Image { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public decimal? OriginalPrice { get; set; }

    public decimal? Rating { get; set; }

    public int ReviewCount { get; set; }

    public int SoldCount { get; set; }

    public string Badge { get; set; } = string.Empty;

    public bool IsSale { get; set; }

    public int DiscountPercent { get; set; }

    public int Stock { get; set; }

    public string Status { get; set; } = string.Empty;

    public string Thumbnail { get; set; } = string.Empty;

    public List<string> GalleryImages { get; set; } = new();

    public List<ProductSpecificationResponseDto> Specifications { get; set; } = new();

    public List<ProductOptionResponseDto> Options { get; set; } = new();

    public List<ProductVariantResponseDto> Variants { get; set; } = new();
}
