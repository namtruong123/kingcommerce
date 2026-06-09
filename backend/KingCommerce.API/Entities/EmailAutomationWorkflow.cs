namespace KingCommerce.API.Entities;

public class EmailAutomationWorkflow : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public string Trigger { get; set; } = "new_subscriber";

    public string Segment { get; set; } = "subscribers";

    public int DelayMinutes { get; set; }

    public Guid? TemplateId { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime? LastRunAt { get; set; }

    public EmailTemplate? Template { get; set; }
}
