namespace KingCommerce.API.DTOs.OrderTracking;

public class UpdateOrderTrackingDto
{
    public string TrackingNumber { get; set; } = string.Empty;

    public string Carrier { get; set; } = string.Empty;

    public string CarrierUrl { get; set; } = string.Empty;

    public string Status { get; set; } = "Pending";

    public string CurrentLocation { get; set; } = string.Empty;

    public DateTime? ShippedDate { get; set; }

    public DateTime? DeliveredDate { get; set; }

    public DateTime? EstimatedDeliveryDate { get; set; }
}

public class CreateTrackingEventDto
{
    public string Status { get; set; } = string.Empty;

    public string Location { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public DateTime? EventTime { get; set; }
}
