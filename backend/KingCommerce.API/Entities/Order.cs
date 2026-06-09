using System.ComponentModel.DataAnnotations;
using KingCommerce.API.Enums;

namespace KingCommerce.API.Entities;

public class Order : BaseEntity
{
    public string OrderCode { get; set; } = string.Empty;

    public Guid? UserId { get; set; }

    public User? User { get; set; }

    public Guid? AddressId { get; set; }

    public UserAddress? Address { get; set; }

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

    [MaxLength(50)]
    public string OrderSource { get; set; } = "web";

    [MaxLength(50)]
    public string OrderIntent { get; set; } = "checkout";

    [MaxLength(100)]
    public string CheckoutSessionId { get; set; } = string.Empty;

    public decimal SubTotal { get; set; }

    public decimal ShippingFee { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal TotalAmount { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.Pending;

    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;

    [Timestamp]
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public ICollection<OrderItem> Items { get; set; }
        = new List<OrderItem>();

    public OrderTracking? Tracking { get; set; }
}
