namespace KingCommerce.API.DTOs.Voucher;

public class ValidateVoucherDto
{
    public string Code { get; set; } = string.Empty;

    public decimal OrderAmount { get; set; }

    public List<ValidateVoucherItemDto> Items { get; set; } = new();
}

public class ValidateVoucherItemDto
{
    public Guid ProductId { get; set; }

    public Guid? ProductVariantId { get; set; }

    public Guid? CategoryId { get; set; }

    public Guid? BrandId { get; set; }

    public decimal Price { get; set; }

    public int Quantity { get; set; }
}

public class VoucherValidationResultDto
{
    public bool IsValid { get; set; }

    public string Code { get; set; } = string.Empty;

    public decimal DiscountAmount { get; set; }

    public string Message { get; set; } = string.Empty;
}
