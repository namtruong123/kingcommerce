namespace KingCommerce.API.Entities;

public class User : BaseEntity
{
    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;

    public Guid RoleId { get; set; }

    public Role Role { get; set; } = null!;

    public ICollection<RefreshToken> RefreshTokens { get; set; }
        = new List<RefreshToken>();

    public ICollection<UserAddress> Addresses { get; set; }
        = new List<UserAddress>();

    public Cart? Cart { get; set; }

    public ICollection<Wishlist> Wishlists { get; set; }
        = new List<Wishlist>();

    public ICollection<Order> Orders { get; set; }
        = new List<Order>();

    public ICollection<Notification> Notifications { get; set; }
        = new List<Notification>();

    public ICollection<ChatConversation> AssignedChatConversations { get; set; }
        = new List<ChatConversation>();

    public ICollection<ChatMessage> SentChatMessages { get; set; }
        = new List<ChatMessage>();
}
