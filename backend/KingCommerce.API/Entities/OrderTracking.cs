namespace KingCommerce.API.Entities;

public class OrderTracking : BaseEntity
{
    public Guid OrderId { get; set; }

    public Order Order { get; set; } = null!;

    public string TrackingNumber { get; set; } = string.Empty;

    public string Carrier { get; set; } = string.Empty;

    public string CarrierUrl { get; set; } = string.Empty;

    public string Status { get; set; } = "Pending";

    public string CurrentLocation { get; set; } = string.Empty;

    public DateTime? ShippedDate { get; set; }

    public DateTime? DeliveredDate { get; set; }

    public DateTime? EstimatedDeliveryDate { get; set; }

    public ICollection<TrackingEvent> Events { get; set; } = new List<TrackingEvent>();
}
