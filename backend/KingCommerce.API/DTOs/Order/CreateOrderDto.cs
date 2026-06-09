namespace KingCommerce.API.DTOs.Order;

public class CreateOrderDto
{
    public Guid AddressId { get; set; }

    public List<OrderItemRequestDto> Items { get; set; } = new();

    public decimal ShippingFee { get; set; }

    public decimal DiscountAmount { get; set; }

    public string? VoucherCode { get; set; }

    public class OrderItemRequestDto
    {
        public Guid ProductId { get; set; }

        public Guid? ProductVariantId { get; set; }

        public int Quantity { get; set; }
    }
}
