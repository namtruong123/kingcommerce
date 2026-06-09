namespace KingCommerce.API.Entities;

public class TrackingEvent : BaseEntity
{
    public Guid OrderTrackingId { get; set; }

    public OrderTracking OrderTracking { get; set; } = null!;

    public DateTime EventTime { get; set; } = DateTime.UtcNow;

    public string Status { get; set; } = string.Empty;

    public string Location { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;
}
