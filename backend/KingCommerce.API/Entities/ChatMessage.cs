namespace KingCommerce.API.Entities;

public class ChatMessage : BaseEntity
{
    public Guid ConversationId { get; set; }

    public ChatConversation Conversation { get; set; } = null!;

    public Guid? SenderUserId { get; set; }

    public User? SenderUser { get; set; }

    public string SenderType { get; set; } = string.Empty;

    public string SenderName { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    public string AttachmentType { get; set; } = string.Empty;

    public string? AttachmentJson { get; set; }

    public DateTime? ReadAt { get; set; }
}
