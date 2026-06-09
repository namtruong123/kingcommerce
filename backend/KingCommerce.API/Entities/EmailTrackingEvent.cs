namespace KingCommerce.API.Entities;

public class EmailTrackingEvent : BaseEntity
{
    public Guid? CampaignId { get; set; }

    public Guid? QueueItemId { get; set; }

    public Guid? SubscriberId { get; set; }

    public string Email { get; set; } = string.Empty;

    public string EventType { get; set; } = "open";

    public string Url { get; set; } = string.Empty;

    public string UserAgent { get; set; } = string.Empty;

    public string IpAddress { get; set; } = string.Empty;

    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;

    public EmailCampaign? Campaign { get; set; }

    public EmailQueueItem? QueueItem { get; set; }

    public NewsletterSubscriber? Subscriber { get; set; }
}
