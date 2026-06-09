using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Chat;
using KingCommerce.API.DTOs.Order;
using KingCommerce.API.Entities;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/support-chat")]
public class SupportChatController : ControllerBase
{
    private const int ChatRetentionDays = 14;

    private readonly ApplicationDbContext _context;
    private readonly SupportChatbotService _chatbotService;
    private readonly OrderService _orderService;

    public SupportChatController(ApplicationDbContext context, SupportChatbotService chatbotService, OrderService orderService)
    {
        _context = context;
        _chatbotService = chatbotService;
        _orderService = orderService;
    }

    [EnableRateLimiting("ChatStrict")]
    [HttpPost("conversations")]
    public async Task<ActionResult<CustomerChatConversationDto>> CreateConversation(
        [FromBody] CreateChatConversationDto dto
    )
    {
        var customerName = dto.CustomerName.Trim();
        var customerPhone = dto.CustomerPhone.Trim();
        var customerEmail = dto.CustomerEmail.Trim();
        var body = dto.Message.Trim();

        if (string.IsNullOrWhiteSpace(customerName)
            || string.IsNullOrWhiteSpace(customerPhone)
            || string.IsNullOrWhiteSpace(customerEmail)
            || string.IsNullOrWhiteSpace(body))
        {
            return BadRequest(new { message = "Tên, số điện thoại, email và nội dung chat là bắt buộc." });
        }

        var now = DateTime.UtcNow;
        var botReply = _chatbotService.CreateReply(body, customerName);
        var conversation = new ChatConversation
        {
            CustomerName = customerName,
            CustomerPhone = customerPhone,
            CustomerEmail = customerEmail,
            AccessToken = Convert.ToHexString(Guid.NewGuid().ToByteArray())
                + Convert.ToHexString(Guid.NewGuid().ToByteArray()),
            LastMessageAt = now.AddMilliseconds(1),
            Messages =
            [
                new ChatMessage
                {
                    SenderType = "Customer",
                    SenderName = customerName,
                    Body = body,
                    AttachmentType = NormalizeAttachmentType(dto.AttachmentType),
                    AttachmentJson = NormalizeAttachmentJson(dto.AttachmentJson),
                    CreatedAt = now
                },
                new ChatMessage
                {
                    SenderType = "Bot",
                    SenderName = "Chatbot hỗ trợ",
                    Body = botReply.Body,
                    CreatedAt = now.AddMilliseconds(1)
                }
            ]
        };

        conversation.Status = botReply.NeedsAgent ? "New" : "Waiting";

        _context.ChatConversations.Add(conversation);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetConversation),
            new { id = conversation.Id, accessToken = conversation.AccessToken },
            ToCustomerDto(conversation)
        );
    }

    [HttpGet("conversations/{id:guid}")]
    public async Task<ActionResult<CustomerChatConversationDto>> GetConversation(
        Guid id,
        [FromQuery] string accessToken
    )
    {
        await PurgeExpiredMessagesAsync();
        var conversation = await GetCustomerConversationAsync(id, accessToken);
        if (conversation == null)
            return NotFound(new { message = "Không tìm thấy phiên chat." });

        var unreadAdminMessages = conversation.Messages
            .Where(x => x.SenderType == "Admin" && x.ReadAt == null)
            .ToList();

        if (unreadAdminMessages.Count > 0)
        {
            var now = DateTime.UtcNow;
            unreadAdminMessages.ForEach(x => x.ReadAt = now);
            await _context.SaveChangesAsync();
        }

        return Ok(ToCustomerDto(conversation));
    }

    [EnableRateLimiting("ChatStrict")]
    [HttpPost("conversations/{id:guid}/messages")]
    public async Task<ActionResult<CustomerChatConversationDto>> SendMessage(
        Guid id,
        [FromBody] CustomerChatMessageDto dto
    )
    {
        await PurgeExpiredMessagesAsync();
        var conversation = await GetCustomerConversationAsync(id, dto.AccessToken);
        if (conversation == null)
            return NotFound(new { message = "Không tìm thấy phiên chat." });

        var body = dto.Body.Trim();
        if (string.IsNullOrWhiteSpace(body))
            return BadRequest(new { message = "Nội dung tin nhắn là bắt buộc." });

        var now = DateTime.UtcNow;
        var botReply = _chatbotService.CreateReply(body, conversation.CustomerName);
        conversation.Messages.Add(new ChatMessage
        {
            SenderType = "Customer",
            SenderName = conversation.CustomerName,
            Body = body,
            AttachmentType = NormalizeAttachmentType(dto.AttachmentType),
            AttachmentJson = NormalizeAttachmentJson(dto.AttachmentJson),
            CreatedAt = now
        });
        conversation.Messages.Add(new ChatMessage
        {
            SenderType = "Bot",
            SenderName = "Chatbot hỗ trợ",
            Body = botReply.Body,
            CreatedAt = now.AddMilliseconds(1)
        });
        conversation.LastMessageAt = now.AddMilliseconds(1);
        conversation.UpdatedAt = now;

        if (botReply.NeedsAgent)
        {
            conversation.Status = "Open";
            conversation.ClosedAt = null;
        }
        else if (conversation.Status == "Closed")
        {
            conversation.Status = "Waiting";
            conversation.ClosedAt = null;
        }

        await _context.SaveChangesAsync();
        return Ok(ToCustomerDto(conversation));
    }

    [HttpPost("conversations/{id:guid}/rating")]
    public async Task<ActionResult<CustomerChatConversationDto>> RateConversation(
        Guid id,
        [FromBody] RateChatConversationDto dto
    )
    {
        var conversation = await GetCustomerConversationAsync(id, dto.AccessToken);
        if (conversation == null)
            return NotFound(new { message = "Không tìm thấy phiên chat." });

        conversation.Rating = Math.Clamp(dto.Rating, 1, 5);
        conversation.RatingComment = (dto.Comment ?? string.Empty).Trim();
        conversation.RatedAt = DateTime.UtcNow;
        conversation.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(ToCustomerDto(conversation));
    }

    [HttpPost("conversations/{id:guid}/orders")]
    public async Task<ActionResult<ChatOrderResultDto>> CreateOrderFromChat(Guid id, [FromBody] CreateChatOrderDto dto)
    {
        await PurgeExpiredMessagesAsync();
        var conversation = await GetCustomerConversationAsync(id, dto.AccessToken);
        if (conversation == null)
            return NotFound(new { message = "Không tìm thấy phiên chat." });

        if (dto.ProductId == Guid.Empty || dto.Quantity <= 0)
            return BadRequest(new { message = "Sản phẩm và số lượng đặt hàng không hợp lệ." });

        var customerNameParts = SplitCustomerName(conversation.CustomerName);
        var checkoutDto = new CheckoutOrderDto
        {
            Customer = new CheckoutCustomerDto
            {
                FirstName = customerNameParts.FirstName,
                LastName = customerNameParts.LastName,
                Phone = conversation.CustomerPhone,
                Email = conversation.CustomerEmail,
                Country = "Việt Nam",
                Province = dto.Province.Trim(),
                District = dto.District.Trim(),
                Ward = dto.Ward.Trim(),
                Address = dto.Address.Trim(),
                AddressNote = dto.AddressNote.Trim(),
                ShippingMethod = NormalizeShippingMethod(dto.ShippingMethod),
                PaymentMethod = NormalizePaymentMethod(dto.PaymentMethod),
                Note = FirstNonEmpty(dto.Note, $"Đơn được tạo từ chat #{conversation.Id}")
            },
            Items =
            [
                new CheckoutOrderItemDto
                {
                    ProductId = dto.ProductId,
                    ProductVariantId = dto.ProductVariantId,
                    Quantity = dto.Quantity
                }
            ],
            ShippingFee = CalculateChatShippingFee(dto.ShippingMethod),
            VoucherCode = dto.VoucherCode
        };

        try
        {
            var order = await _orderService.CreateCheckoutOrderAsync(checkoutDto);
            var now = DateTime.UtcNow;
            conversation.Messages.Add(new ChatMessage
            {
                SenderType = "Customer",
                SenderName = conversation.CustomerName,
                Body = $"Tôi đã đặt hàng qua chat. Mã đơn hàng: {order.OrderCode}.",
                AttachmentType = "order",
                AttachmentJson = BuildOrderAttachmentJson(order),
                CreatedAt = now
            });
            conversation.Messages.Add(new ChatMessage
            {
                SenderType = "Bot",
                SenderName = "Chatbot hỗ trợ",
                Body = $"Huy Phát đã nhận đơn hàng {order.OrderCode}. Nhân viên sẽ kiểm tra tồn kho và xác nhận giao hàng sớm nhất.",
                CreatedAt = now.AddMilliseconds(1)
            });
            conversation.LastMessageAt = now.AddMilliseconds(1);
            conversation.UpdatedAt = now;
            conversation.Status = "Open";
            conversation.ClosedAt = null;

            await _context.SaveChangesAsync();
            return Ok(new ChatOrderResultDto
            {
                Order = order,
                Conversation = ToCustomerDto(conversation)
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    private async Task<ChatConversation?> GetCustomerConversationAsync(Guid id, string accessToken)
    {
        var token = accessToken?.Trim();
        if (string.IsNullOrWhiteSpace(token))
            return null;

        var cutoff = DateTime.UtcNow.AddDays(-ChatRetentionDays);

        return await _context.ChatConversations
            .Include(x => x.Messages
                .Where(message => message.CreatedAt >= cutoff)
                .OrderBy(message => message.CreatedAt))
            .FirstOrDefaultAsync(x => x.Id == id && x.AccessToken == token);
    }

    private async Task PurgeExpiredMessagesAsync()
    {
        var cutoff = DateTime.UtcNow.AddDays(-ChatRetentionDays);
        var expiredMessages = await _context.ChatMessages
            .Where(x => x.CreatedAt < cutoff)
            .Take(500)
            .ToListAsync();

        if (expiredMessages.Count == 0)
            return;

        _context.ChatMessages.RemoveRange(expiredMessages);
        await _context.SaveChangesAsync();
    }

    private static CustomerChatConversationDto ToCustomerDto(ChatConversation conversation)
    {
        return new CustomerChatConversationDto
        {
            Id = conversation.Id,
            AccessToken = conversation.AccessToken,
            CustomerName = conversation.CustomerName,
            Status = conversation.Status,
            CreatedAt = conversation.CreatedAt,
            LastMessageAt = conversation.LastMessageAt,
            Rating = conversation.Rating,
            RatingComment = conversation.RatingComment,
            RatedAt = conversation.RatedAt,
            Messages = conversation.Messages
                .OrderBy(x => x.CreatedAt)
                .Select(ToMessageDto)
                .ToList()
        };
    }

    internal static ChatMessageDto ToMessageDto(ChatMessage message)
    {
        return new ChatMessageDto
        {
            Id = message.Id,
            SenderType = message.SenderType,
            SenderName = message.SenderName,
            Body = message.Body,
            AttachmentType = message.AttachmentType,
            AttachmentJson = message.AttachmentJson,
            CreatedAt = message.CreatedAt,
            ReadAt = message.ReadAt
        };
    }

    internal static string NormalizeAttachmentType(string? value)
    {
        var type = value?.Trim() ?? string.Empty;
        return type.Length > 40 ? type[..40] : type;
    }

    internal static string? NormalizeAttachmentJson(string? value)
    {
        var json = value?.Trim();
        if (string.IsNullOrWhiteSpace(json))
            return null;

        return json.Length > 4_000_000 ? json[..4_000_000] : json;
    }

    private static (string FirstName, string LastName) SplitCustomerName(string value)
    {
        var parts = (value ?? string.Empty)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

        if (parts.Length == 0)
            return ("Khách hàng", string.Empty);
        if (parts.Length == 1)
            return (parts[0], string.Empty);

        return (parts[^1], string.Join(" ", parts[..^1]));
    }

    private static string NormalizeShippingMethod(string? value)
    {
        var method = value?.Trim().ToLowerInvariant();
        return method is "pickup" or "inner_city" or "nationwide" ? method : "inner_city";
    }

    private static string NormalizePaymentMethod(string? value)
    {
        var method = value?.Trim().ToLowerInvariant();
        return method is "cod" or "bank" or "online" ? method : "cod";
    }

    private static decimal CalculateChatShippingFee(string? shippingMethod)
    {
        return NormalizeShippingMethod(shippingMethod) switch
        {
            "pickup" => 0,
            "nationwide" => 45000,
            _ => 35000
        };
    }

    private static string FirstNonEmpty(params string?[] values)
    {
        return values.FirstOrDefault(value => !string.IsNullOrWhiteSpace(value))?.Trim() ?? string.Empty;
    }

    private static string BuildOrderAttachmentJson(OrderDto order)
    {
        var firstItem = order.Items.FirstOrDefault();
        var itemCount = order.Items.Count;
        return System.Text.Json.JsonSerializer.Serialize(new
        {
            kind = "order",
            orderCode = order.OrderCode,
            title = $"Đơn hàng {order.OrderCode}",
            subtitle = itemCount > 1 ? $"{itemCount} sản phẩm - {firstItem?.ProductName ?? string.Empty}" : firstItem?.ProductName ?? "Đơn hàng qua chat",
            image = firstItem?.ProductThumbnail ?? string.Empty,
            priceText = $"{order.TotalAmount.ToString("N0", System.Globalization.CultureInfo.GetCultureInfo("vi-VN"))}đ",
            status = order.Status.ToString(),
            href = $"/orders?code={Uri.EscapeDataString(order.OrderCode)}"
        });
    }
}
