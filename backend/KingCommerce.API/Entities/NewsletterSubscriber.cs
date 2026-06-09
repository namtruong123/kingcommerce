namespace KingCommerce.API.Entities;

public class NewsletterSubscriber : BaseEntity
{
    public string Email { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string Source { get; set; } = "footer";

    public string Status { get; set; } = "Subscribed";

    public string Preferences { get; set; } = "quote,promotion,newsletter";

    public string ConsentText { get; set; } = string.Empty;

    public DateTime ConsentAt { get; set; } = DateTime.UtcNow;

    public DateTime? UnsubscribedAt { get; set; }

    public DateTime? LastEmailSentAt { get; set; }

    public int SentCount { get; set; }

    public string Note { get; set; } = string.Empty;
}
