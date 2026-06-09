using KingCommerce.API.Enums;

namespace KingCommerce.API.DTOs.Order;

public class OrderDto
{
    public Guid Id { get; set; }

    public string OrderCode { get; set; } = string.Empty;

    public Guid? UserId { get; set; }

    public Guid? AddressId { get; set; }

    public string CustomerName { get; set; } = string.Empty;

    public string CustomerPhone { get; set; } = string.Empty;

    public string CustomerEmail { get; set; } = string.Empty;

    public string CompanyName { get; set; } = string.Empty;

    public string ShippingAddress { get; set; } = string.Empty;

    public string Province { get; set; } = string.Empty;

    public string District { get; set; } = string.Empty;

    public string Ward { get; set; } = string.Empty;

    public string PaymentMethod { get; set; } = string.Empty;

    public string ShippingMethod { get; set; } = string.Empty;

    public bool NeedInvoice { get; set; }

    public string TaxCode { get; set; } = string.Empty;

    public string InvoiceAddress { get; set; } = string.Empty;

    public string InvoiceEmail { get; set; } = string.Empty;

    public string VoucherCode { get; set; } = string.Empty;

    public string CustomerNote { get; set; } = string.Empty;

    public string OrderSource { get; set; } = string.Empty;

    public string OrderIntent { get; set; } = string.Empty;

    public string CheckoutSessionId { get; set; } = string.Empty;

    public List<OrderItemDto> Items { get; set; } = new();

    public decimal SubTotal { get; set; }

    public decimal ShippingFee { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal TotalAmount { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.Pending;

    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }
}
