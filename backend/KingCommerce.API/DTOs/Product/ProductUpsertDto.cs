namespace KingCommerce.API.DTOs.Product;

public class ProductUpsertDto
{
    public string Name { get; set; } = string.Empty;
    public string? Slug { get; set; }
    public string ProductCode { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string Description { get; set; } = string.Empty;
    public string? OverviewHtml { get; set; }
    public string? OverviewJson { get; set; }
    public string? CategoryId { get; set; }
    public string? BrandId { get; set; }
    public string? Badge { get; set; }
    public string Status { get; set; } = "active";
    public string Image { get; set; } = string.Empty;
    public List<string> GalleryImages { get; set; } = new();
    public decimal? Rating { get; set; }
    public int ReviewCount { get; set; }
    public int SoldCount { get; set; }

    public List<ProductOptionUpsertDto> Options { get; set; } = new();
    public List<ProductVariantUpsertDto> Variants { get; set; } = new();
    public List<ProductSpecificationUpsertDto> Specifications { get; set; } = new();
    
    // Helper methods for Guid conversion
    public Guid GetCategoryIdAsGuid()
    {
        if (string.IsNullOrWhiteSpace(CategoryId))
            return Guid.Empty;
        return Guid.TryParse(CategoryId, out var guid) && guid != Guid.Empty ? guid : Guid.Empty;
    }
    
    public Guid GetBrandIdAsGuid()
    {
        if (string.IsNullOrWhiteSpace(BrandId))
            return Guid.Empty;
        return Guid.TryParse(BrandId, out var guid) && guid != Guid.Empty ? guid : Guid.Empty;
    }
    
    public bool IsValidCategoryAndBrand()
    {
        return GetCategoryIdAsGuid() != Guid.Empty && GetBrandIdAsGuid() != Guid.Empty;
    }
}

public class ProductOptionUpsertDto
{
    public string Name { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public List<ProductOptionValueUpsertDto> Values { get; set; } = new();
}

public class ProductOptionValueUpsertDto
{
    public string Value { get; set; } = string.Empty;
    public string DisplayValue { get; set; } = string.Empty;
    public string? ColorCode { get; set; }
}

public class ProductVariantUpsertDto
{
    public Guid Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public int Stock { get; set; }
    public string? Image { get; set; }
    public bool IsDefault { get; set; }
    public string Status { get; set; } = "active";
    public List<string> OptionValues { get; set; } = new();
}

public class ProductSpecificationUpsertDto
{
    public string GroupName { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}
