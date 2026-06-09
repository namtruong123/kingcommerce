namespace KingCommerce.API.DTOs.OrderTracking;

public class OrderTrackingDto
{
    public Guid Id { get; set; }

    public Guid OrderId { get; set; }

    public string OrderCode { get; set; } = string.Empty;

    public string TrackingNumber { get; set; } = string.Empty;

    public string Carrier { get; set; } = string.Empty;

    public string CarrierUrl { get; set; } = string.Empty;

    public string Status { get; set; } = "Pending";

    public string CurrentLocation { get; set; } = string.Empty;

    public DateTime? ShippedDate { get; set; }

    public DateTime? DeliveredDate { get; set; }

    public DateTime? EstimatedDeliveryDate { get; set; }

    public List<TrackingEventDto> Events { get; set; } = new();
}

public class TrackingEventDto
{
    public Guid Id { get; set; }

    public DateTime EventTime { get; set; }

    public string Status { get; set; } = string.Empty;

    public string Location { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;
}
