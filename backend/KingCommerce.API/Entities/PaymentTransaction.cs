namespace KingCommerce.API.Entities;

public class PaymentTransaction : BaseEntity
{
    public Guid OrderId { get; set; }

    public Order Order { get; set; } = null!;

    public string Provider { get; set; } = string.Empty;

    public string TransactionCode { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public string Status { get; set; } = string.Empty;
}
