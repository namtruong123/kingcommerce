namespace KingCommerce.API.DTOs.Payment;

public class InitiatePaymentDto
{
    public Guid OrderId { get; set; }

    public string Method { get; set; } = "vnpay";

    public string? ReturnUrl { get; set; }
}
