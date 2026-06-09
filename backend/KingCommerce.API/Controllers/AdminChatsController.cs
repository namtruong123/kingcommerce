using System.Security.Claims;
using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Chat;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;
using System.Text;

namespace KingCommerce.API.Controllers;

[Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales")]
[ApiController]
[Route("api/admin/chats")]
public class AdminChatsController : ControllerBase
{
    private const int ChatRetentionDays = 14;

    private static readonly HashSet<string> AllowedStatuses =
        ["New", "Open", "Waiting", "Closed"];

    private readonly ApplicationDbContext _context;

    public AdminChatsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<List<AdminChatConversationSummaryDto>>> GetConversations(
        [FromQuery] string? status,
        [FromQuery] string? search
    )
    {
        await PurgeExpiredMessagesAsync();
        var cutoff = DateTime.UtcNow.AddDays(-ChatRetentionDays);
        var query = _context.ChatConversations
            .Include(x => x.AssignedAdmin)
            .Include(x => x.Messages.Where(message => message.CreatedAt >= cutoff))
            .AsNoTracking()
            .Where(x => x.LastMessageAt >= cutoff)
            .AsQueryable();

        var normalizedStatus = NormalizeStatus(status);
        if (normalizedStatus != null)
            query = query.Where(x => x.Status == normalizedStatus);

        var term = search?.Trim();
        if (!string.IsNullOrWhiteSpace(term))
        {
            query = query.Where(x =>
                x.CustomerName.Contains(term)
                || x.CustomerPhone.Contains(term)
                || x.CustomerEmail.Contains(term)
            );
        }

        var conversations = await query
            .OrderByDescending(x => x.LastMessageAt)
            .Take(200)
            .ToListAsync();

        return Ok(conversations.Select(ToSummaryDto).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AdminChatConversationDto>> GetConversation(Guid id)
    {
        await PurgeExpiredMessagesAsync();
        var conversation = await GetConversationAsync(id);
        if (conversation == null)
            return NotFound(new { message = "Không tìm thấy hội thoại." });

        await MarkCustomerMessagesReadAsync(conversation);
        return Ok(ToAdminDto(conversation));
    }

    [HttpGet("product-suggestions")]
    public async Task<ActionResult<List<AdminChatProductSuggestionDto>>> GetProductSuggestions(
        [FromQuery] string? q,
        [FromQuery] int limit = 8
    )
    {
        var tokens = Tokenize(q ?? string.Empty);
        var products = await _context.Products
            .Include(x => x.Brand)
            .Include(x => x.Category)
            .Include(x => x.Specifications)
            .AsNoTracking()
            .Where(x => !x.IsDeleted && x.Status == "active")
            .Take(500)
            .ToListAsync();

        var suggestions = products
            .Select(product => new { Product = product, Score = ScoreProduct(product, tokens) })
            .Where(x => x.Score > 0 || tokens.Count == 0)
            .OrderByDescending(x => x.Score)
            .ThenByDescending(x => x.Product.Stock > 0)
            .ThenByDescending(x => x.Product.SoldCount)
            .Take(Math.Clamp(limit, 1, 20))
            .Select(x => new AdminChatProductSuggestionDto
            {
                Id = x.Product.Id,
                Name = x.Product.Name,
                ProductCode = x.Product.ProductCode,
                Brand = x.Product.Brand?.Name ?? string.Empty,
                Category = x.Product.Category?.Name ?? string.Empty,
                Image = x.Product.Thumbnail,
                Price = x.Product.Price,
                OriginalPrice = x.Product.OriginalPrice,
                Stock = x.Product.Stock,
                Score = x.Score
            })
            .ToList();

        return Ok(suggestions);
    }

    [HttpPost("{id:guid}/messages")]
    public async Task<ActionResult<AdminChatConversationDto>> SendMessage(
        Guid id,
        [FromBody] AdminChatMessageDto dto
    )
    {
        var conversation = await GetConversationAsync(id);
        if (conversation == null)
            return NotFound(new { message = "Không tìm thấy hội thoại." });

        var body = dto.Body.Trim();
        if (string.IsNullOrWhiteSpace(body))
            return BadRequest(new { message = "Nội dung tin nhắn là bắt buộc." });

        var admin = await GetCurrentUserAsync();
        if (admin == null)
            return Unauthorized();

        var now = DateTime.UtcNow;
        conversation.Messages.Add(new ChatMessage
        {
            SenderType = "Admin",
            SenderName = admin.FullName,
            SenderUserId = admin.Id,
            Body = body,
            AttachmentType = SupportChatController.NormalizeAttachmentType(dto.AttachmentType),
            AttachmentJson = SupportChatController.NormalizeAttachmentJson(dto.AttachmentJson),
            CreatedAt = now
        });
        conversation.LastMessageAt = now;
        conversation.UpdatedAt = now;
        conversation.Status = conversation.Status == "Closed" ? "Open" : "Waiting";
        conversation.ClosedAt = null;
        conversation.AssignedAdminId ??= admin.Id;

        await MarkCustomerMessagesReadAsync(conversation, saveChanges: false);
        await _context.SaveChangesAsync();
        return Ok(ToAdminDto(conversation));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<AdminChatConversationDto>> UpdateConversation(
        Guid id,
        [FromBody] UpdateAdminChatConversationDto dto
    )
    {
        var conversation = await GetConversationAsync(id);
        if (conversation == null)
            return NotFound(new { message = "Không tìm thấy hội thoại." });

        var status = NormalizeStatus(dto.Status);
        if (dto.Status != null && status == null)
            return BadRequest(new { message = "Trạng thái chat không hợp lệ." });

        var now = DateTime.UtcNow;
        if (status != null)
        {
            conversation.Status = status;
            conversation.ClosedAt = status == "Closed" ? now : null;
        }

        if (dto.InternalNote != null)
            conversation.InternalNote = dto.InternalNote.Trim();

        if (dto.AssignToMe)
        {
            var admin = await GetCurrentUserAsync();
            if (admin == null)
                return Unauthorized();

            conversation.AssignedAdminId = admin.Id;
        }

        conversation.UpdatedAt = now;
        await _context.SaveChangesAsync();
        return Ok(ToAdminDto(conversation));
    }

    private async Task<ChatConversation?> GetConversationAsync(Guid id)
    {
        var cutoff = DateTime.UtcNow.AddDays(-ChatRetentionDays);

        return await _context.ChatConversations
            .Include(x => x.AssignedAdmin)
            .Include(x => x.Messages
                .Where(message => message.CreatedAt >= cutoff)
                .OrderBy(message => message.CreatedAt))
            .FirstOrDefaultAsync(x => x.Id == id);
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

    private async Task<User?> GetCurrentUserAsync()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!Guid.TryParse(userId, out var parsedUserId))
            return null;

        return await _context.Users.FirstOrDefaultAsync(x => x.Id == parsedUserId);
    }

    private async Task MarkCustomerMessagesReadAsync(
        ChatConversation conversation,
        bool saveChanges = true
    )
    {
        var unreadMessages = conversation.Messages
            .Where(x => x.SenderType == "Customer" && x.ReadAt == null)
            .ToList();

        if (unreadMessages.Count == 0)
            return;

        var now = DateTime.UtcNow;
        unreadMessages.ForEach(x => x.ReadAt = now);
        if (saveChanges)
            await _context.SaveChangesAsync();
    }

    private static string? NormalizeStatus(string? status)
    {
        if (string.IsNullOrWhiteSpace(status))
            return null;

        var candidate = AllowedStatuses.FirstOrDefault(x =>
            string.Equals(x, status.Trim(), StringComparison.OrdinalIgnoreCase)
        );
        return candidate;
    }

    private static AdminChatConversationSummaryDto ToSummaryDto(ChatConversation conversation)
    {
        var lastMessage = conversation.Messages
            .OrderByDescending(x => x.CreatedAt)
            .FirstOrDefault();

        return new AdminChatConversationSummaryDto
        {
            Id = conversation.Id,
            CreatedAt = conversation.CreatedAt,
            CustomerName = conversation.CustomerName,
            CustomerPhone = conversation.CustomerPhone,
            CustomerEmail = conversation.CustomerEmail,
            Status = conversation.Status,
            AssignedAdminName = conversation.AssignedAdmin?.FullName ?? string.Empty,
            LastMessageAt = conversation.LastMessageAt,
            LastMessagePreview = lastMessage?.Body ?? string.Empty,
            UnreadCustomerMessages = conversation.Messages.Count(x =>
                x.SenderType == "Customer" && x.ReadAt == null
            ),
            MessageCount = conversation.Messages.Count,
            CustomerMessageCount = conversation.Messages.Count(x => x.SenderType == "Customer"),
            AdminMessageCount = conversation.Messages.Count(x => x.SenderType == "Admin"),
            BotMessageCount = conversation.Messages.Count(x => x.SenderType == "Bot"),
            LastCustomerMessageAt = conversation.Messages
                .Where(x => x.SenderType == "Customer")
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => (DateTime?)x.CreatedAt)
                .FirstOrDefault(),
            LastAdminMessageAt = conversation.Messages
                .Where(x => x.SenderType == "Admin")
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => (DateTime?)x.CreatedAt)
                .FirstOrDefault(),
            Rating = conversation.Rating,
            RatingComment = conversation.RatingComment,
            RatedAt = conversation.RatedAt
        };
    }

    private static AdminChatConversationDto ToAdminDto(ChatConversation conversation)
    {
        var summary = ToSummaryDto(conversation);
        return new AdminChatConversationDto
        {
            Id = summary.Id,
            CreatedAt = summary.CreatedAt,
            CustomerName = summary.CustomerName,
            CustomerPhone = summary.CustomerPhone,
            CustomerEmail = summary.CustomerEmail,
            Status = summary.Status,
            AssignedAdminId = conversation.AssignedAdminId,
            AssignedAdminName = summary.AssignedAdminName,
            InternalNote = conversation.InternalNote,
            ClosedAt = conversation.ClosedAt,
            LastMessageAt = summary.LastMessageAt,
            LastMessagePreview = summary.LastMessagePreview,
            UnreadCustomerMessages = summary.UnreadCustomerMessages,
            MessageCount = summary.MessageCount,
            CustomerMessageCount = summary.CustomerMessageCount,
            AdminMessageCount = summary.AdminMessageCount,
            BotMessageCount = summary.BotMessageCount,
            LastCustomerMessageAt = summary.LastCustomerMessageAt,
            LastAdminMessageAt = summary.LastAdminMessageAt,
            Messages = conversation.Messages
                .OrderBy(x => x.CreatedAt)
                .Select(SupportChatController.ToMessageDto)
                .ToList()
        };
    }

    private static int ScoreProduct(Product product, List<string> tokens)
    {
        var text = Normalize(string.Join(" ", new[]
        {
            product.Name,
            product.ProductCode,
            product.Brand?.Name,
            product.Category?.Name,
            product.ShortDescription,
            product.Description,
            product.Specs
        }.Where(value => !string.IsNullOrWhiteSpace(value))));

        text += " " + Normalize(string.Join(" ", product.Specifications.Select(x => $"{x.GroupName} {x.Name} {x.Value}")));

        var score = tokens.Sum(token => text.Contains(token, StringComparison.Ordinal) ? token.Length + 2 : 0);
        if (product.Stock > 0) score += 5;
        if (product.OriginalPrice.HasValue && product.OriginalPrice > product.Price) score += 2;
        score += Math.Min(product.SoldCount / 50, 8);
        return score;
    }

    private static List<string> Tokenize(string value)
    {
        var stopWords = new HashSet<string> { "cho", "can", "hoi", "tu", "van", "gia", "hang", "san", "pham", "minh", "toi", "anh", "chi", "em" };
        return Normalize(value)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(token => token.Length >= 2 && !stopWords.Contains(token))
            .Distinct()
            .Take(20)
            .ToList();
    }

    private static string Normalize(string value)
    {
        var decomposed = value.ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(decomposed.Length);

        foreach (var character in decomposed)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
                builder.Append(character);
        }

        return builder.ToString()
            .Normalize(NormalizationForm.FormC)
            .Replace('đ', 'd')
            .Replace('Đ', 'd');
    }
}
