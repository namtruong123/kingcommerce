namespace KingCommerce.API.Entities;

public class EmailCampaign : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public string Subject { get; set; } = string.Empty;

    public string PreviewText { get; set; } = string.Empty;

    public Guid? TemplateId { get; set; }

    public string Segment { get; set; } = "subscribers";

    public string Status { get; set; } = "Draft";

    public DateTime? ScheduledAt { get; set; }

    public DateTime? SentAt { get; set; }

    public int RecipientCount { get; set; }

    public int SentCount { get; set; }

    public int FailedCount { get; set; }

    public int OpenCount { get; set; }

    public int ClickCount { get; set; }

    public bool AbTestEnabled { get; set; }

    public string VariantASubject { get; set; } = string.Empty;

    public string VariantBSubject { get; set; } = string.Empty;

    public string WinningVariant { get; set; } = string.Empty;

    public EmailTemplate? Template { get; set; }
}
