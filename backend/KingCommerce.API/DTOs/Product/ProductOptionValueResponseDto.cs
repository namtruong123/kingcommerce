namespace KingCommerce.API.DTOs.Product;

public class ProductOptionValueResponseDto
{
    public Guid Id { get; set; }
    public string Value { get; set; } = string.Empty;
    public string DisplayValue { get; set; } = string.Empty;
    public string? ColorCode { get; set; }
}
