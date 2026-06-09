namespace KingCommerce.API.DTOs.Cart;

public class AddToCartDto
{
    public Guid ProductId { get; set; }

    public Guid? ProductVariantId { get; set; }

    public int Quantity { get; set; }
}
