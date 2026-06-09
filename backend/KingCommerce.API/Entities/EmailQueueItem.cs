namespace KingCommerce.API.Entities;

public class EmailQueueItem : BaseEntity
{
    public Guid? CampaignId { get; set; }

    public Guid? TemplateId { get; set; }

    public string RecipientEmail { get; set; } = string.Empty;

    public string Subject { get; set; } = string.Empty;

    public string PreviewText { get; set; } = string.Empty;

    public string HtmlBody { get; set; } = string.Empty;

    public string PlainTextBody { get; set; } = string.Empty;

    public string Status { get; set; } = "Queued";

    public DateTime? ScheduledAt { get; set; }

    public DateTime? SentAt { get; set; }

    public int AttemptCount { get; set; }

    public string LastError { get; set; } = string.Empty;

    public EmailCampaign? Campaign { get; set; }

    public EmailTemplate? Template { get; set; }
}
