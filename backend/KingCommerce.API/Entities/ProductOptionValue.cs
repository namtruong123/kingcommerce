namespace KingCommerce.API.Entities;

public class ProductOptionValue : BaseEntity
{
    public string Value { get; set; } = string.Empty; // e.g., "red"
    public string DisplayValue { get; set; } = string.Empty; // e.g., "Đỏ"
    public string? ColorCode { get; set; } // e.g., "#FF0000"

    public Guid ProductOptionId { get; set; }
    public ProductOption Option { get; set; } = null!;
    
    public ICollection<ProductVariantOptionValue> VariantOptionValues { get; set; } = new List<ProductVariantOptionValue>();
}