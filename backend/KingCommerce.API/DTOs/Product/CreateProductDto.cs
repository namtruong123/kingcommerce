namespace KingCommerce.API.DTOs.Product;

public class CreateProductDto
{
    public string Name { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public decimal? OriginalPrice { get; set; }

    public string ProductCode { get; set; } = string.Empty;

    public string Specs { get; set; } = string.Empty;

    public decimal? Rating { get; set; }

    public int ReviewCount { get; set; }

    public int SoldCount { get; set; }

    public string Badge { get; set; } = string.Empty;

    public string Status { get; set; } = "active";

    public int Stock { get; set; }

    public string Thumbnail { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public Guid CategoryId { get; set; }

    public Guid BrandId { get; set; }
}
