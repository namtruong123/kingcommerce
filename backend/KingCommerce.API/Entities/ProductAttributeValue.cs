namespace KingCommerce.API.Entities;

public class ProductAttributeValue : BaseEntity
{
    public Guid ProductId { get; set; }

    public Product Product { get; set; } = null!;

    public Guid ProductAttributeId { get; set; }

    public ProductAttribute ProductAttribute { get; set; } = null!;

    public string Value { get; set; } = string.Empty;
}
