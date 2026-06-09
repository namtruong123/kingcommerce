namespace KingCommerce.API.DTOs.Product;

public class ProductOptionResponseDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public List<ProductOptionValueResponseDto> Values { get; set; } = new();
}
