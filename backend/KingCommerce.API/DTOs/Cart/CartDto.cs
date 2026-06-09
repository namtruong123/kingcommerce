namespace KingCommerce.API.DTOs.Cart;

public class CartDto
{
    public Guid Id { get; set; }

    public List<CartItemDto> Items { get; set; } = new();

    public int TotalItems => Items.Sum(x => x.Quantity);

    public decimal TotalPrice => Items.Sum(x => x.TotalPrice);
}
