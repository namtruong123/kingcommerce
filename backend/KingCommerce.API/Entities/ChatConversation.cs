namespace KingCommerce.API.Entities;

public class ChatConversation : BaseEntity
{
    public string CustomerName { get; set; } = string.Empty;

    public string CustomerPhone { get; set; } = string.Empty;

    public string CustomerEmail { get; set; } = string.Empty;

    public string AccessToken { get; set; } = string.Empty;

    public string Status { get; set; } = "New";

    public string InternalNote { get; set; } = string.Empty;

    public Guid? AssignedAdminId { get; set; }

    public User? AssignedAdmin { get; set; }

    public DateTime LastMessageAt { get; set; } = DateTime.UtcNow;

    public DateTime? ClosedAt { get; set; }

    public int? Rating { get; set; }

    public string RatingComment { get; set; } = string.Empty;

    public DateTime? RatedAt { get; set; }

    public ICollection<ChatMessage> Messages { get; set; }
        = new List<ChatMessage>();
}
