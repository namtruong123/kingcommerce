namespace KingCommerce.API.DTOs.Product;

public class ProductVariantResponseDto
{
    public Guid Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public int Stock { get; set; }
    public string? Image { get; set; }
    public bool IsDefault { get; set; }
    public List<string> OptionValues { get; set; } = new();
}
