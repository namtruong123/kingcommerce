namespace KingCommerce.API.DTOs.Order;

public class OrderItemDto
{
    public Guid Id { get; set; }

    public Guid ProductId { get; set; }

    public string ProductName { get; set; } = string.Empty;

    public string ProductCode { get; set; } = string.Empty;

    public string ProductThumbnail { get; set; } = string.Empty;

    public Guid? ProductVariantId { get; set; }

    public string? ProductVariantName { get; set; }

    public int Quantity { get; set; }

    public decimal Price { get; set; }

    public decimal TotalPrice => Price * Quantity;
}
