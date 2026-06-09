namespace KingCommerce.API.Entities;

public class ProductImage : BaseEntity
{
    public string ImageUrl { get; set; } = string.Empty;

    public bool IsMain { get; set; }

    public Guid ProductId { get; set; }

    public Product Product { get; set; } = null!;
}
