namespace KingCommerce.API.Entities;

public class ProductVariant : BaseEntity
{
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }

    public decimal? OriginalPrice { get; set; }

    public int Stock { get; set; }

    public string? Image { get; set; }

    public bool IsDefault { get; set; }

    public string Status { get; set; } = "active";

    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public ICollection<ProductVariantOptionValue> VariantOptionValues { get; set; } = new List<ProductVariantOptionValue>();
}
