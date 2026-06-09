namespace KingCommerce.API.Entities;

public class ProductOption : BaseEntity
{
    public string Name { get; set; } = string.Empty; // e.g., "color"
    public string DisplayName { get; set; } = string.Empty; // e.g., "Màu sắc"
    
    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public ICollection<ProductOptionValue> Values { get; set; } = new List<ProductOptionValue>();
}