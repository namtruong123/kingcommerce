using KingCommerce.API.DTOs.Catalog;

namespace KingCommerce.API.DTOs.Product;

public class HomepageProductsDto
{
    public HomepageProductGroupDto KeyboardMouse { get; set; } = new();

    public HomepageProductGroupDto CableConverter { get; set; } = new();

    public List<BrandDto> FeaturedBrands { get; set; } = new();

    public List<BrandShowcaseDto> BrandShowcase { get; set; } = new();
}

public class HomepageProductGroupDto
{
    public List<string> Tabs { get; set; } = new();

    public Dictionary<string, List<ProductResponseDto>> Products { get; set; } = new();
}

public class BrandShowcaseDto
{
    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Image { get; set; } = string.Empty;
}
