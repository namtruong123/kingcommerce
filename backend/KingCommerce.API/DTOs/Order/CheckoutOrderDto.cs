namespace KingCommerce.API.DTOs.Order;

public class CheckoutOrderDto
{
    public CheckoutCustomerDto Customer { get; set; } = new();

    public List<CheckoutOrderItemDto> Items { get; set; } = new();

    public decimal ShippingFee { get; set; }

    public string? VoucherCode { get; set; }

    public string Source { get; set; } = "web";

    public string Intent { get; set; } = "checkout";

    public string CheckoutSessionId { get; set; } = string.Empty;
}

public class CheckoutCustomerDto
{
    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;

    public string CompanyName { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Country { get; set; } = "Việt Nam";

    public string Province { get; set; } = string.Empty;

    public string District { get; set; } = string.Empty;

    public string Ward { get; set; } = string.Empty;

    public string Address { get; set; } = string.Empty;

    public string AddressNote { get; set; } = string.Empty;

    public string ShippingMethod { get; set; } = string.Empty;

    public string PaymentMethod { get; set; } = string.Empty;

    public bool NeedInvoice { get; set; }

    public string InvoiceCompanyName { get; set; } = string.Empty;

    public string TaxCode { get; set; } = string.Empty;

    public string InvoiceAddress { get; set; } = string.Empty;

    public string InvoiceEmail { get; set; } = string.Empty;

    public string Note { get; set; } = string.Empty;
}

public class CheckoutOrderItemDto
{
    public Guid ProductId { get; set; }

    public Guid? ProductVariantId { get; set; }

    public int Quantity { get; set; }
}

public class CheckoutValidationDto
{
    public bool IsValid { get; set; }

    public decimal SubTotal { get; set; }

    public decimal ShippingFee { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal TotalAmount { get; set; }

    public List<CheckoutValidationItemDto> Items { get; set; } = new();

    public List<string> Warnings { get; set; } = new();

    public string Message { get; set; } = string.Empty;
}

public class CheckoutValidationItemDto
{
    public Guid ProductId { get; set; }

    public Guid? ProductVariantId { get; set; }

    public string ProductName { get; set; } = string.Empty;

    public string ProductCode { get; set; } = string.Empty;

    public int RequestedQuantity { get; set; }

    public int AvailableStock { get; set; }

    public decimal UnitPrice { get; set; }

    public bool IsAvailable { get; set; }

    public string Message { get; set; } = string.Empty;
}
