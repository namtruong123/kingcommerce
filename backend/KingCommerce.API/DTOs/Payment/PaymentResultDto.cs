namespace KingCommerce.API.DTOs.Payment;

public class PaymentResultDto
{
    public Guid Id { get; set; }

    public Guid OrderId { get; set; }

    public string OrderCode { get; set; } = string.Empty;

    public string Provider { get; set; } = string.Empty;

    public string TransactionCode { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public string Status { get; set; } = string.Empty;

    public string? PaymentUrl { get; set; }

    public string? Message { get; set; }
}
