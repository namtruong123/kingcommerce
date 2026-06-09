namespace KingCommerce.API.Entities;

public class ProductSpecification : BaseEntity
{
    public string GroupName { get; set; } = string.Empty; // e.g., "Màn hình"
    public string Name { get; set; } = string.Empty; // e.g., "Độ phân giải"
    public string Value { get; set; } = string.Empty; // e.g., "4K"

    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;
}