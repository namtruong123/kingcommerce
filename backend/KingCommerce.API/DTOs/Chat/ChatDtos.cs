using System.ComponentModel.DataAnnotations;
using KingCommerce.API.DTOs.Order;

namespace KingCommerce.API.DTOs.Chat;

public class CreateChatConversationDto
{
    [Required, MaxLength(200)]
    public string CustomerName { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string CustomerPhone { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(200)]
    public string CustomerEmail { get; set; } = string.Empty;

    [Required, MaxLength(2400)]
    public string Message { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? AttachmentType { get; set; }

    public string? AttachmentJson { get; set; }
}

public class CustomerChatMessageDto
{
    [Required, MaxLength(120)]
    public string AccessToken { get; set; } = string.Empty;

    [Required, MaxLength(2400)]
    public string Body { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? AttachmentType { get; set; }

    public string? AttachmentJson { get; set; }
}

public class AdminChatMessageDto
{
    [Required, MaxLength(2400)]
    public string Body { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? AttachmentType { get; set; }

    public string? AttachmentJson { get; set; }
}

public class UpdateAdminChatConversationDto
{
    [MaxLength(40)]
    public string? Status { get; set; }

    public string? InternalNote { get; set; }

    public bool AssignToMe { get; set; }
}

public class RateChatConversationDto
{
    [Required, MaxLength(120)]
    public string AccessToken { get; set; } = string.Empty;

    [Range(1, 5)]
    public int Rating { get; set; }

    [MaxLength(800)]
    public string? Comment { get; set; }
}

public class CreateChatOrderDto
{
    [Required, MaxLength(120)]
    public string AccessToken { get; set; } = string.Empty;

    [Required]
    public Guid ProductId { get; set; }

    public Guid? ProductVariantId { get; set; }

    [Range(1, 99)]
    public int Quantity { get; set; } = 1;

    [Required, MaxLength(300)]
    public string Address { get; set; } = string.Empty;

    [MaxLength(300)]
    public string AddressNote { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string Province { get; set; } = string.Empty;

    [MaxLength(120)]
    public string District { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string Ward { get; set; } = string.Empty;

    [MaxLength(40)]
    public string ShippingMethod { get; set; } = "inner_city";

    [MaxLength(40)]
    public string PaymentMethod { get; set; } = "cod";

    [MaxLength(1000)]
    public string Note { get; set; } = string.Empty;

    [MaxLength(50)]
    public string? VoucherCode { get; set; }
}

public class ChatOrderResultDto
{
    public OrderDto Order { get; set; } = new();

    public CustomerChatConversationDto Conversation { get; set; } = new();
}

public class AdminChatProductSuggestionDto
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string ProductCode { get; set; } = string.Empty;

    public string Brand { get; set; } = string.Empty;

    public string Category { get; set; } = string.Empty;

    public string Image { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public decimal? OriginalPrice { get; set; }

    public int Stock { get; set; }

    public int Score { get; set; }
}

public class ChatMessageDto
{
    public Guid Id { get; set; }

    public string SenderType { get; set; } = string.Empty;

    public string SenderName { get; set; } = string.Empty;

    public string Body { get; set; } = string.Empty;

    public string AttachmentType { get; set; } = string.Empty;

    public string? AttachmentJson { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? ReadAt { get; set; }
}

public class CustomerChatConversationDto
{
    public Guid Id { get; set; }

    public string AccessToken { get; set; } = string.Empty;

    public string CustomerName { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    public DateTime LastMessageAt { get; set; }

    public int? Rating { get; set; }

    public string RatingComment { get; set; } = string.Empty;

    public DateTime? RatedAt { get; set; }

    public List<ChatMessageDto> Messages { get; set; } = [];
}

public class AdminChatConversationSummaryDto
{
    public Guid Id { get; set; }

    public DateTime CreatedAt { get; set; }

    public string CustomerName { get; set; } = string.Empty;

    public string CustomerPhone { get; set; } = string.Empty;

    public string CustomerEmail { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public string AssignedAdminName { get; set; } = string.Empty;

    public string LastMessagePreview { get; set; } = string.Empty;

    public DateTime LastMessageAt { get; set; }

    public int UnreadCustomerMessages { get; set; }

    public int MessageCount { get; set; }

    public int CustomerMessageCount { get; set; }

    public int AdminMessageCount { get; set; }

    public int BotMessageCount { get; set; }

    public DateTime? LastCustomerMessageAt { get; set; }

    public DateTime? LastAdminMessageAt { get; set; }

    public int? Rating { get; set; }

    public string RatingComment { get; set; } = string.Empty;

    public DateTime? RatedAt { get; set; }
}

public class AdminChatConversationDto : AdminChatConversationSummaryDto
{
    public Guid? AssignedAdminId { get; set; }

    public string InternalNote { get; set; } = string.Empty;

    public DateTime? ClosedAt { get; set; }

    public List<ChatMessageDto> Messages { get; set; } = [];
}
