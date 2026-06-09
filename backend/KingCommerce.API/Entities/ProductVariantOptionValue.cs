namespace KingCommerce.API.Entities;

public class ProductVariantOptionValue : BaseEntity
{
    public Guid ProductVariantId { get; set; }
    public ProductVariant ProductVariant { get; set; } = null!;

    public Guid ProductOptionValueId { get; set; }
    public ProductOptionValue ProductOptionValue { get; set; } = null!;
}