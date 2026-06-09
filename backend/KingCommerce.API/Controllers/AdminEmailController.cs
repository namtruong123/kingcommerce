using System.Net.Mail;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/admin/email")]
[Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Marketing")]
public class AdminEmailController : ControllerBase
{
    private static readonly HashSet<string> AllowedSubscriberStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "Subscribed",
        "Unsubscribed",
        "Bounced"
    };

    private readonly EmailService _emailService;
    private readonly ApplicationDbContext _context;

    public AdminEmailController(EmailService emailService, ApplicationDbContext context)
    {
        _emailService = emailService;
        _context = context;
    }

    [HttpGet("diagnostics")]
    public IActionResult Diagnostics()
    {
        return Ok(_emailService.GetDiagnostics());
    }

    [HttpPost("test")]
    public async Task<IActionResult> SendTest([FromBody] SendTestEmailDto dto)
    {
        var email = NormalizeEmail(dto.To);
        if (email is null)
            return BadRequest(new { message = "Email nhận test không hợp lệ." });

        var result = await _emailService.SendTestEmailAsync(email);
        return result.Success ? Ok(result) : BadRequest(result);
    }

    [HttpPost("preview")]
    public IActionResult Preview([FromBody] AdminManualEmailDto dto)
    {
        var validation = ValidateManualEmail(dto, allowEmptyRecipients: true);
        if (validation is not null)
            return BadRequest(new { message = validation });

        return Ok(new { html = _emailService.PreviewManualEmail(ToManualRequest(dto)) });
    }

    [HttpPost("send")]
    public async Task<ActionResult<AdminEmailSendResultDto>> SendManual([FromBody] AdminManualEmailDto dto)
    {
        var validation = ValidateManualEmail(dto, allowEmptyRecipients: false);
        if (validation is not null)
            return BadRequest(new { message = validation });

        var recipients = await ResolveRecipientsAsync(dto);
        if (recipients.Count == 0)
            return BadRequest(new { message = "Vui lòng nhập người nhận hoặc chọn nhóm subscriber/khách hàng." });

        var result = new AdminEmailSendResultDto { RecipientCount = recipients.Count };
        var request = ToManualRequest(dto);

        foreach (var email in recipients)
        {
            var sendResult = await _emailService.SendManualEmailAsync(email, request);
            if (sendResult.Success)
            {
                result.SentCount++;
                await MarkSubscriberSentAsync(email);
            }
            else if (sendResult.Status == "skipped")
            {
                result.SkippedCount++;
            }
            else
            {
                result.FailedCount++;
                if (result.FailedEmails.Count < 20)
                    result.FailedEmails.Add(email);
            }
        }

        result.Message = result.FailedCount == 0
            ? $"Đã gửi email cho {result.SentCount} người nhận."
            : $"Đã gửi {result.SentCount}/{result.RecipientCount} email. Có {result.FailedCount} email lỗi.";

        return Ok(result);
    }

    [HttpGet("subscribers")]
    public async Task<ActionResult<List<NewsletterSubscriberDto>>> GetSubscribers([FromQuery] string? status, [FromQuery] string? q)
    {
        var query = _context.NewsletterSubscribers.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && status != "all")
            query = query.Where(x => x.Status == status);

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(x =>
                x.Email.ToLower().Contains(term) ||
                x.Phone.ToLower().Contains(term) ||
                x.FullName.ToLower().Contains(term));
        }

        var items = await query
            .OrderByDescending(x => x.CreatedAt)
            .Take(500)
            .Select(x => ToSubscriberDto(x))
            .ToListAsync();

        return Ok(items);
    }

    [HttpPost("subscribers")]
    public async Task<ActionResult<NewsletterSubscriberDto>> UpsertSubscriber([FromBody] AdminNewsletterSubscriberUpsertDto dto)
    {
        var email = NormalizeEmail(dto.Email);
        if (email is null)
            return BadRequest(new { message = "Email không hợp lệ." });

        var nextStatus = NormalizeSubscriberStatus(dto.Status);
        if (nextStatus is null)
            return BadRequest(new { message = "Trạng thái subscriber không hợp lệ." });

        var subscriber = await _context.NewsletterSubscribers.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Email == email);
        if (subscriber is null)
        {
            subscriber = new NewsletterSubscriber { Email = email, ConsentAt = DateTime.UtcNow };
            _context.NewsletterSubscribers.Add(subscriber);
        }

        subscriber.IsDeleted = false;
        subscriber.FullName = dto.FullName?.Trim() ?? string.Empty;
        subscriber.Phone = dto.Phone?.Trim() ?? string.Empty;
        subscriber.Source = string.IsNullOrWhiteSpace(dto.Source) ? "admin" : dto.Source.Trim();
        subscriber.Status = nextStatus;
        subscriber.Preferences = string.IsNullOrWhiteSpace(dto.Preferences) ? "quote,promotion,newsletter" : dto.Preferences.Trim();
        subscriber.Note = dto.Note?.Trim() ?? string.Empty;
        subscriber.UpdatedAt = DateTime.UtcNow;
        subscriber.UnsubscribedAt = subscriber.Status == "Unsubscribed" ? DateTime.UtcNow : null;

        await _context.SaveChangesAsync();
        return Ok(ToSubscriberDto(subscriber));
    }

    [HttpPatch("subscribers/{id:guid}/status")]
    public async Task<IActionResult> UpdateSubscriberStatus(Guid id, [FromBody] UpdateSubscriberStatusDto dto)
    {
        var nextStatus = NormalizeSubscriberStatus(dto.Status);
        if (nextStatus is null)
            return BadRequest(new { message = "Trạng thái subscriber không hợp lệ." });

        var subscriber = await _context.NewsletterSubscribers.FirstOrDefaultAsync(x => x.Id == id);
        if (subscriber is null)
            return NotFound();

        subscriber.Status = nextStatus;
        subscriber.UnsubscribedAt = subscriber.Status == "Unsubscribed" ? DateTime.UtcNow : null;
        subscriber.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return Ok(ToSubscriberDto(subscriber));
    }

    [HttpDelete("subscribers/{id:guid}")]
    public async Task<IActionResult> DeleteSubscriber(Guid id)
    {
        var subscriber = await _context.NewsletterSubscribers.FirstOrDefaultAsync(x => x.Id == id);
        if (subscriber is null)
            return NotFound();

        subscriber.IsDeleted = true;
        subscriber.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview()
    {
        var subscribers = await _context.NewsletterSubscribers.IgnoreQueryFilters().ToListAsync();
        var queued = await _context.EmailQueueItems.CountAsync(x => x.Status == "Queued");
        var sentQueue = await _context.EmailQueueItems.CountAsync(x => x.Status == "Sent");
        var failedQueue = await _context.EmailQueueItems.CountAsync(x => x.Status == "Failed");
        var campaigns = await _context.EmailCampaigns.CountAsync();
        var templates = await _context.EmailTemplates.CountAsync(x => x.IsActive);
        var automations = await _context.EmailAutomationWorkflows.CountAsync(x => x.IsActive);
        var opens = await _context.EmailTrackingEvents.CountAsync(x => x.EventType == "open");
        var clicks = await _context.EmailTrackingEvents.CountAsync(x => x.EventType == "click");

        return Ok(new EmailMarketingOverviewDto
        {
            SubscriberCount = subscribers.Count(x => x.Status == "Subscribed" && !x.IsDeleted),
            UnsubscribedCount = subscribers.Count(x => x.Status == "Unsubscribed" && !x.IsDeleted),
            BouncedCount = subscribers.Count(x => x.Status == "Bounced" && !x.IsDeleted),
            CampaignCount = campaigns,
            TemplateCount = templates,
            AutomationCount = automations,
            QueuedCount = queued,
            SentCount = sentQueue + subscribers.Sum(x => x.SentCount),
            FailedCount = failedQueue,
            OpenCount = opens,
            ClickCount = clicks,
            OpenRate = sentQueue == 0 ? 0 : Math.Round(opens * 100m / sentQueue, 1),
            ClickRate = sentQueue == 0 ? 0 : Math.Round(clicks * 100m / sentQueue, 1)
        });
    }

    [HttpGet("templates")]
    public async Task<ActionResult<List<EmailTemplateDto>>> GetTemplates()
    {
        await EnsureDefaultTemplatesAsync();
        var items = await _context.EmailTemplates
            .OrderByDescending(x => x.IsDefault)
            .ThenBy(x => x.Category)
            .ThenBy(x => x.Name)
            .Select(x => ToTemplateDto(x))
            .ToListAsync();

        return Ok(items);
    }

    [HttpPost("templates")]
    public async Task<ActionResult<EmailTemplateDto>> SaveTemplate([FromBody] EmailTemplateUpsertDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Subject))
            return BadRequest(new { message = "Tên mẫu và tiêu đề email là bắt buộc." });

        var key = NormalizeKey(dto.Key, dto.Name);
        var template = dto.Id.HasValue
            ? await _context.EmailTemplates.FirstOrDefaultAsync(x => x.Id == dto.Id.Value)
            : await _context.EmailTemplates.FirstOrDefaultAsync(x => x.Key == key);

        if (template is null)
        {
            template = new EmailTemplate { Id = Guid.NewGuid(), Key = key };
            _context.EmailTemplates.Add(template);
        }

        template.Name = dto.Name.Trim();
        template.Category = string.IsNullOrWhiteSpace(dto.Category) ? "newsletter" : dto.Category.Trim();
        template.Subject = dto.Subject.Trim();
        template.PreviewText = dto.PreviewText?.Trim() ?? string.Empty;
        template.HtmlBody = dto.HtmlBody?.Trim() ?? string.Empty;
        template.PlainTextBody = dto.PlainTextBody?.Trim() ?? string.Empty;
        template.IsDefault = dto.IsDefault;
        template.IsActive = dto.IsActive;
        template.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return Ok(ToTemplateDto(template));
    }

    [HttpDelete("templates/{id:guid}")]
    public async Task<IActionResult> DeleteTemplate(Guid id)
    {
        var template = await _context.EmailTemplates.FirstOrDefaultAsync(x => x.Id == id);
        if (template is null) return NotFound();
        template.IsDeleted = true;
        template.IsActive = false;
        template.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("campaigns")]
    public async Task<ActionResult<List<EmailCampaignDto>>> GetCampaigns()
    {
        var items = await _context.EmailCampaigns
            .Include(x => x.Template)
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => ToCampaignDto(x))
            .ToListAsync();
        return Ok(items);
    }

    [HttpPost("campaigns")]
    public async Task<ActionResult<EmailCampaignDto>> SaveCampaign([FromBody] EmailCampaignUpsertDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Subject))
            return BadRequest(new { message = "Tên chiến dịch và tiêu đề email là bắt buộc." });

        var campaign = dto.Id.HasValue
            ? await _context.EmailCampaigns.FirstOrDefaultAsync(x => x.Id == dto.Id.Value)
            : null;

        if (campaign is null)
        {
            campaign = new EmailCampaign { Id = Guid.NewGuid() };
            _context.EmailCampaigns.Add(campaign);
        }

        campaign.Name = dto.Name.Trim();
        campaign.Subject = dto.Subject.Trim();
        campaign.PreviewText = dto.PreviewText?.Trim() ?? string.Empty;
        campaign.TemplateId = dto.TemplateId;
        campaign.Segment = string.IsNullOrWhiteSpace(dto.Segment) ? "subscribers" : dto.Segment.Trim();
        campaign.Status = string.IsNullOrWhiteSpace(dto.Status) ? "Draft" : dto.Status.Trim();
        campaign.ScheduledAt = dto.ScheduledAt;
        campaign.AbTestEnabled = dto.AbTestEnabled;
        campaign.VariantASubject = dto.VariantASubject?.Trim() ?? string.Empty;
        campaign.VariantBSubject = dto.VariantBSubject?.Trim() ?? string.Empty;
        campaign.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        await _context.Entry(campaign).Reference(x => x.Template).LoadAsync();
        return Ok(ToCampaignDto(campaign));
    }

    [HttpDelete("campaigns/{id:guid}")]
    public async Task<IActionResult> DeleteCampaign(Guid id)
    {
        var campaign = await _context.EmailCampaigns.FirstOrDefaultAsync(x => x.Id == id);
        if (campaign is null) return NotFound();
        campaign.IsDeleted = true;
        campaign.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("campaigns/{id:guid}/enqueue")]
    public async Task<ActionResult<EmailCampaignDto>> EnqueueCampaign(Guid id)
    {
        var campaign = await _context.EmailCampaigns.Include(x => x.Template).FirstOrDefaultAsync(x => x.Id == id);
        if (campaign is null) return NotFound();

        var template = campaign.Template ?? await _context.EmailTemplates.FirstOrDefaultAsync(x => x.IsActive);
        if (template is null)
            return BadRequest(new { message = "Vui lòng tạo ít nhất một email template trước khi tạo hàng đợi." });

        var recipients = await ResolveCampaignRecipientsAsync(campaign.Segment);
        if (recipients.Count == 0)
            return BadRequest(new { message = "Không có người nhận phù hợp với segment đã chọn." });

        var existingEmails = await _context.EmailQueueItems
            .Where(x => x.CampaignId == campaign.Id && x.Status != "Failed")
            .Select(x => x.RecipientEmail)
            .ToListAsync();
        var existing = existingEmails.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var schedule = campaign.ScheduledAt ?? DateTime.UtcNow;

        foreach (var email in recipients.Where(x => !existing.Contains(x)))
        {
            _context.EmailQueueItems.Add(new EmailQueueItem
            {
                Id = Guid.NewGuid(),
                CampaignId = campaign.Id,
                TemplateId = template.Id,
                RecipientEmail = email,
                Subject = campaign.AbTestEnabled && !string.IsNullOrWhiteSpace(campaign.VariantBSubject) && Random.Shared.Next(0, 2) == 1
                    ? campaign.VariantBSubject
                    : campaign.Subject,
                PreviewText = campaign.PreviewText,
                HtmlBody = template.HtmlBody,
                PlainTextBody = template.PlainTextBody,
                Status = "Queued",
                ScheduledAt = schedule
            });
        }

        campaign.Status = schedule > DateTime.UtcNow ? "Scheduled" : "Queued";
        campaign.RecipientCount = recipients.Count;
        campaign.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(ToCampaignDto(campaign));
    }

    [HttpGet("queue")]
    public async Task<ActionResult<List<EmailQueueItemDto>>> GetQueue([FromQuery] string? status)
    {
        var query = _context.EmailQueueItems.Include(x => x.Campaign).AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && status != "all")
            query = query.Where(x => x.Status == status);

        var items = await query
            .OrderByDescending(x => x.CreatedAt)
            .Take(500)
            .Select(x => ToQueueDto(x))
            .ToListAsync();
        return Ok(items);
    }

    [HttpPost("queue/process")]
    public async Task<IActionResult> ProcessQueue([FromQuery] int limit = 25)
    {
        var now = DateTime.UtcNow;
        var items = await _context.EmailQueueItems
            .Where(x => x.Status == "Queued" && (x.ScheduledAt == null || x.ScheduledAt <= now))
            .OrderBy(x => x.CreatedAt)
            .Take(Math.Clamp(limit, 1, 100))
            .ToListAsync();

        var sent = 0;
        var failed = 0;
        foreach (var item in items)
        {
            if (await SendQueueItemAsync(item)) sent++; else failed++;
        }

        return Ok(new { sent, failed, processed = items.Count });
    }

    [HttpPost("queue/{id:guid}/send-now")]
    public async Task<IActionResult> SendQueueItem(Guid id)
    {
        var item = await _context.EmailQueueItems.FirstOrDefaultAsync(x => x.Id == id);
        if (item is null) return NotFound();
        var success = await SendQueueItemAsync(item);
        return success ? Ok(ToQueueDto(item)) : BadRequest(ToQueueDto(item));
    }

    [HttpGet("automations")]
    public async Task<ActionResult<List<EmailAutomationWorkflowDto>>> GetAutomations()
    {
        var items = await _context.EmailAutomationWorkflows
            .Include(x => x.Template)
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => ToAutomationDto(x))
            .ToListAsync();
        return Ok(items);
    }

    [HttpPost("automations")]
    public async Task<ActionResult<EmailAutomationWorkflowDto>> SaveAutomation([FromBody] EmailAutomationWorkflowUpsertDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { message = "Tên automation là bắt buộc." });

        var item = dto.Id.HasValue
            ? await _context.EmailAutomationWorkflows.FirstOrDefaultAsync(x => x.Id == dto.Id.Value)
            : null;

        if (item is null)
        {
            item = new EmailAutomationWorkflow { Id = Guid.NewGuid() };
            _context.EmailAutomationWorkflows.Add(item);
        }

        item.Name = dto.Name.Trim();
        item.Trigger = string.IsNullOrWhiteSpace(dto.Trigger) ? "new_subscriber" : dto.Trigger.Trim();
        item.Segment = string.IsNullOrWhiteSpace(dto.Segment) ? "subscribers" : dto.Segment.Trim();
        item.DelayMinutes = Math.Max(0, dto.DelayMinutes);
        item.TemplateId = dto.TemplateId;
        item.IsActive = dto.IsActive;
        item.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        await _context.Entry(item).Reference(x => x.Template).LoadAsync();
        return Ok(ToAutomationDto(item));
    }

    [HttpDelete("automations/{id:guid}")]
    public async Task<IActionResult> DeleteAutomation(Guid id)
    {
        var item = await _context.EmailAutomationWorkflows.FirstOrDefaultAsync(x => x.Id == id);
        if (item is null) return NotFound();
        item.IsDeleted = true;
        item.IsActive = false;
        item.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("tracking")]
    public async Task<ActionResult<List<EmailTrackingEventDto>>> GetTracking([FromQuery] Guid? campaignId)
    {
        var query = _context.EmailTrackingEvents.AsQueryable();
        if (campaignId.HasValue)
            query = query.Where(x => x.CampaignId == campaignId.Value);

        var items = await query
            .OrderByDescending(x => x.OccurredAt)
            .Take(300)
            .Select(x => ToTrackingDto(x))
            .ToListAsync();
        return Ok(items);
    }

    private async Task<List<string>> ResolveRecipientsAsync(AdminManualEmailDto dto)
    {
        var recipients = dto.Emails
            .SelectMany(SplitEmails)
            .Select(NormalizeEmail)
            .Where(x => x is not null)
            .Select(x => x!)
            .ToList();

        if (dto.IncludeSubscribers)
        {
            recipients.AddRange(await _context.NewsletterSubscribers
                .Where(x => x.Status == "Subscribed")
                .Select(x => x.Email)
                .ToListAsync());
        }

        if (dto.IncludeRecentCustomers)
        {
            recipients.AddRange(await _context.Orders
                .Where(x => !string.IsNullOrWhiteSpace(x.CustomerEmail))
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => x.CustomerEmail)
                .Distinct()
                .Take(Math.Clamp(dto.RecentCustomerLimit, 1, 500))
                .ToListAsync());
        }

        return recipients
            .Select(NormalizeEmail)
            .Where(x => x is not null)
            .Select(x => x!)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private async Task<List<string>> ResolveCampaignRecipientsAsync(string segment)
    {
        var normalized = (segment ?? string.Empty).Trim().ToLowerInvariant();
        var recipients = new List<string>();

        if (normalized is "recent_customers" or "all")
        {
            recipients.AddRange(await _context.Orders
                .Where(x => !string.IsNullOrWhiteSpace(x.CustomerEmail))
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => x.CustomerEmail)
                .Distinct()
                .Take(1000)
                .ToListAsync());
        }

        if (normalized is "subscribers" or "all" or "promotion" or "newsletter" or "")
        {
            recipients.AddRange(await _context.NewsletterSubscribers
                .Where(x => x.Status == "Subscribed")
                .Select(x => x.Email)
                .ToListAsync());
        }

        return recipients
            .Select(NormalizeEmail)
            .Where(x => x is not null)
            .Select(x => x!)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private async Task<bool> SendQueueItemAsync(EmailQueueItem item)
    {
        item.Status = "Sending";
        item.AttemptCount++;
        item.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        var result = await _emailService.SendManualEmailAsync(item.RecipientEmail, new ManualEmailRequest(
            item.Subject,
            item.PreviewText,
            item.HtmlBody,
            item.PlainTextBody,
            new Dictionary<string, string>
            {
                ["campaign_id"] = item.CampaignId?.ToString() ?? string.Empty,
                ["queue_id"] = item.Id.ToString()
            },
            true));

        if (result.Success)
        {
            item.Status = "Sent";
            item.SentAt = DateTime.UtcNow;
            item.LastError = string.Empty;
            if (item.CampaignId.HasValue)
            {
                var campaign = await _context.EmailCampaigns.FirstOrDefaultAsync(x => x.Id == item.CampaignId.Value);
                if (campaign is not null)
                {
                    campaign.SentCount++;
                    campaign.Status = "Sending";
                    campaign.UpdatedAt = DateTime.UtcNow;
                    campaign.SentAt ??= DateTime.UtcNow;
                }
            }
            await MarkSubscriberSentAsync(item.RecipientEmail);
        }
        else
        {
            item.Status = result.Status == "skipped" ? "Skipped" : "Failed";
            item.LastError = result.Message;
            if (item.CampaignId.HasValue)
            {
                var campaign = await _context.EmailCampaigns.FirstOrDefaultAsync(x => x.Id == item.CampaignId.Value);
                if (campaign is not null)
                {
                    campaign.FailedCount++;
                    campaign.UpdatedAt = DateTime.UtcNow;
                }
            }
        }

        item.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        await CompleteCampaignIfDoneAsync(item.CampaignId);
        return result.Success;
    }

    private async Task CompleteCampaignIfDoneAsync(Guid? campaignId)
    {
        if (!campaignId.HasValue) return;

        var remaining = await _context.EmailQueueItems.CountAsync(x =>
            x.CampaignId == campaignId.Value &&
            (x.Status == "Queued" || x.Status == "Sending"));

        if (remaining > 0) return;

        var campaign = await _context.EmailCampaigns.FirstOrDefaultAsync(x => x.Id == campaignId.Value);
        if (campaign is null) return;

        campaign.Status = "Sent";
        campaign.SentAt ??= DateTime.UtcNow;
        campaign.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    private async Task EnsureDefaultTemplatesAsync()
    {
        if (await _context.EmailTemplates.AnyAsync())
            return;

        var defaults = new[]
        {
            new EmailTemplate
            {
                Id = Guid.NewGuid(),
                Key = "quote-default",
                Name = "Báo giá nhanh",
                Category = "quote",
                Subject = "Bảng giá và ưu đãi mới từ Huy Phát Electronics",
                PreviewText = "Cập nhật sản phẩm, báo giá và ưu đãi mới nhất.",
                HtmlBody = DefaultTemplateHtml("Báo giá nhanh", "Ưu đãi mới dành cho anh/chị", "Huy Phát gửi anh/chị bảng giá và các lựa chọn sản phẩm phù hợp cho nhu cầu dự án, đại lý và doanh nghiệp.", "Xem sản phẩm ngay"),
                IsDefault = true,
                IsActive = true
            },
            new EmailTemplate
            {
                Id = Guid.NewGuid(),
                Key = "promotion-default",
                Name = "Khuyến mãi",
                Category = "promotion",
                Subject = "Ưu đãi thiết bị kết nối từ Huy Phát Electronics",
                PreviewText = "Giá tốt cho hub, cáp, bộ chuyển đổi, bàn phím chuột và phụ kiện.",
                HtmlBody = DefaultTemplateHtml("Khuyến mãi", "Ưu đãi thiết bị kết nối cho cửa hàng và doanh nghiệp", "Nhận báo giá nhanh, hàng có VAT, hỗ trợ chọn đúng mã theo số lượng.", "Nhận báo giá ngay"),
                IsDefault = true,
                IsActive = true
            },
            new EmailTemplate
            {
                Id = Guid.NewGuid(),
                Key = "new-product-default",
                Name = "Sản phẩm mới",
                Category = "new-product",
                Subject = "Hàng mới vừa về kho Huy Phát Electronics",
                PreviewText = "Cập nhật nhanh các sản phẩm mới, có VAT và sẵn kho.",
                HtmlBody = DefaultTemplateHtml("Sản phẩm mới", "Hàng mới vừa về kho Huy Phát", "Anh/chị có thể tham khảo các dòng sản phẩm mới, sản phẩm có VAT và hàng sẵn kho để lên báo giá nhanh hơn.", "Xem hàng mới"),
                IsDefault = true,
                IsActive = true
            }
        };

        _context.EmailTemplates.AddRange(defaults);
        await _context.SaveChangesAsync();
    }

    private static string DefaultTemplateHtml(string eyebrow, string title, string body, string cta)
    {
        return $@"
            <div style=""border:1px solid #dbeafe;border-radius:20px;overflow:hidden;background:#ffffff;font-family:'Montserrat','Segoe UI',Arial,sans-serif;font-weight:500;"">
              <div style=""padding:22px 24px;background:#ffffff;border-bottom:3px solid #e31b35;"">
                <img src=""{{{{logo_url}}}}"" alt=""Huy Phát Electronics"" width=""210"" style=""display:block;width:210px;max-width:210px;height:auto;border:0;"">
              </div>
              <div style=""padding:26px;"">
                <p style=""margin:0 0 10px;color:#4169e1;font-size:12px;font-weight:700;text-transform:uppercase;"">{eyebrow}</p>
                <h2 style=""margin:0 0 14px;color:#0f172a;font-size:26px;line-height:34px;font-weight:700;"">{title}</h2>
                <p style=""margin:0 0 18px;color:#475569;font-size:15px;line-height:25px;"">{body}</p>
                <table role=""presentation"" width=""100%"" cellpadding=""0"" cellspacing=""0"" style=""margin:18px 0;border-collapse:separate;border-spacing:0 8px;"">
                  <tr><td style=""padding:12px 14px;border-radius:12px;background:#f1f5ff;color:#1e293b;font-weight:600;"">Có VAT, hỗ trợ báo giá nhanh</td></tr>
                  <tr><td style=""padding:12px 14px;border-radius:12px;background:#fff7ed;color:#1e293b;font-weight:600;"">Tư vấn đúng mã, đúng tồn kho, đúng nhu cầu</td></tr>
                  <tr><td style=""padding:12px 14px;border-radius:12px;background:#f0fdf4;color:#1e293b;font-weight:600;"">Hotline/Zalo: {{{{hotline}}}}</td></tr>
                </table>
                <a href=""{{{{website_url}}}}"" style=""display:inline-block;border-radius:999px;background:#ff9418;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 20px;"">{cta}</a>
              </div>
            </div>";
    }

    private static string NormalizeKey(string? key, string fallback)
    {
        var raw = string.IsNullOrWhiteSpace(key) ? fallback : key;
        var normalized = new string(raw.Trim().ToLowerInvariant().Select(ch => char.IsLetterOrDigit(ch) ? ch : '-').ToArray());
        while (normalized.Contains("--", StringComparison.Ordinal))
            normalized = normalized.Replace("--", "-", StringComparison.Ordinal);
        return normalized.Trim('-');
    }

    private async Task MarkSubscriberSentAsync(string email)
    {
        var subscriber = await _context.NewsletterSubscribers.FirstOrDefaultAsync(x => x.Email == email);
        if (subscriber is null) return;

        subscriber.LastEmailSentAt = DateTime.UtcNow;
        subscriber.SentCount++;
        subscriber.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    private static string? ValidateManualEmail(AdminManualEmailDto dto, bool allowEmptyRecipients)
    {
        if (string.IsNullOrWhiteSpace(dto.Subject))
            return "Tiêu đề email là bắt buộc.";

        if (string.IsNullOrWhiteSpace(dto.HtmlBody) && string.IsNullOrWhiteSpace(dto.PlainTextBody))
            return "Nội dung email là bắt buộc.";

        if (!allowEmptyRecipients && dto.Emails.Count == 0 && !dto.IncludeSubscribers && !dto.IncludeRecentCustomers)
            return "Vui lòng nhập người nhận hoặc chọn nhóm gửi.";

        return null;
    }

    private static ManualEmailRequest ToManualRequest(AdminManualEmailDto dto)
    {
        return new ManualEmailRequest(
            dto.Subject.Trim(),
            dto.PreviewText?.Trim() ?? string.Empty,
            dto.HtmlBody?.Trim() ?? string.Empty,
            dto.PlainTextBody?.Trim() ?? string.Empty,
            dto.MergeTags ?? new Dictionary<string, string>(),
            dto.IncludeUnsubscribeLink);
    }

    private static NewsletterSubscriberDto ToSubscriberDto(NewsletterSubscriber subscriber)
    {
        return new NewsletterSubscriberDto
        {
            Id = subscriber.Id,
            Email = subscriber.Email,
            Phone = subscriber.Phone,
            FullName = subscriber.FullName,
            Source = subscriber.Source,
            Status = subscriber.Status,
            Preferences = subscriber.Preferences,
            ConsentAt = subscriber.ConsentAt,
            CreatedAt = subscriber.CreatedAt,
            UnsubscribedAt = subscriber.UnsubscribedAt,
            LastEmailSentAt = subscriber.LastEmailSentAt,
            SentCount = subscriber.SentCount,
            Note = subscriber.Note
        };
    }

    private static EmailTemplateDto ToTemplateDto(EmailTemplate template)
    {
        return new EmailTemplateDto
        {
            Id = template.Id,
            Key = template.Key,
            Name = template.Name,
            Category = template.Category,
            Subject = template.Subject,
            PreviewText = template.PreviewText,
            HtmlBody = template.HtmlBody,
            PlainTextBody = template.PlainTextBody,
            IsDefault = template.IsDefault,
            IsActive = template.IsActive,
            CreatedAt = template.CreatedAt,
            UpdatedAt = template.UpdatedAt
        };
    }

    private static EmailCampaignDto ToCampaignDto(EmailCampaign campaign)
    {
        return new EmailCampaignDto
        {
            Id = campaign.Id,
            Name = campaign.Name,
            Subject = campaign.Subject,
            PreviewText = campaign.PreviewText,
            TemplateId = campaign.TemplateId,
            TemplateName = campaign.Template?.Name ?? string.Empty,
            Segment = campaign.Segment,
            Status = campaign.Status,
            ScheduledAt = campaign.ScheduledAt,
            SentAt = campaign.SentAt,
            RecipientCount = campaign.RecipientCount,
            SentCount = campaign.SentCount,
            FailedCount = campaign.FailedCount,
            OpenCount = campaign.OpenCount,
            ClickCount = campaign.ClickCount,
            AbTestEnabled = campaign.AbTestEnabled,
            VariantASubject = campaign.VariantASubject,
            VariantBSubject = campaign.VariantBSubject,
            WinningVariant = campaign.WinningVariant,
            CreatedAt = campaign.CreatedAt,
            UpdatedAt = campaign.UpdatedAt
        };
    }

    private static EmailQueueItemDto ToQueueDto(EmailQueueItem item)
    {
        return new EmailQueueItemDto
        {
            Id = item.Id,
            CampaignId = item.CampaignId,
            CampaignName = item.Campaign?.Name ?? string.Empty,
            TemplateId = item.TemplateId,
            RecipientEmail = item.RecipientEmail,
            Subject = item.Subject,
            Status = item.Status,
            ScheduledAt = item.ScheduledAt,
            SentAt = item.SentAt,
            AttemptCount = item.AttemptCount,
            LastError = item.LastError,
            CreatedAt = item.CreatedAt,
            UpdatedAt = item.UpdatedAt
        };
    }

    private static EmailAutomationWorkflowDto ToAutomationDto(EmailAutomationWorkflow item)
    {
        return new EmailAutomationWorkflowDto
        {
            Id = item.Id,
            Name = item.Name,
            Trigger = item.Trigger,
            Segment = item.Segment,
            DelayMinutes = item.DelayMinutes,
            TemplateId = item.TemplateId,
            TemplateName = item.Template?.Name ?? string.Empty,
            IsActive = item.IsActive,
            LastRunAt = item.LastRunAt,
            CreatedAt = item.CreatedAt,
            UpdatedAt = item.UpdatedAt
        };
    }

    private static EmailTrackingEventDto ToTrackingDto(EmailTrackingEvent item)
    {
        return new EmailTrackingEventDto
        {
            Id = item.Id,
            CampaignId = item.CampaignId,
            QueueItemId = item.QueueItemId,
            SubscriberId = item.SubscriberId,
            Email = item.Email,
            EventType = item.EventType,
            Url = item.Url,
            UserAgent = item.UserAgent,
            IpAddress = item.IpAddress,
            OccurredAt = item.OccurredAt
        };
    }

    private static IEnumerable<string> SplitEmails(string value)
    {
        return (value ?? string.Empty).Split(new[] { ',', ';', '\n', '\r', ' ' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    private static string? NormalizeEmail(string? value)
    {
        var email = (value ?? string.Empty).Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email)) return null;

        try
        {
            return new MailAddress(email).Address;
        }
        catch
        {
            return null;
        }
    }

    private static string? NormalizeSubscriberStatus(string? value)
    {
        var status = string.IsNullOrWhiteSpace(value) ? "Subscribed" : value.Trim();
        return AllowedSubscriberStatuses.FirstOrDefault(x => string.Equals(x, status, StringComparison.OrdinalIgnoreCase));
    }
}

public class SendTestEmailDto
{
    public string To { get; set; } = string.Empty;
}

public class AdminManualEmailDto
{
    public List<string> Emails { get; set; } = new();
    public bool IncludeSubscribers { get; set; }
    public bool IncludeRecentCustomers { get; set; }
    public int RecentCustomerLimit { get; set; } = 100;
    public string Subject { get; set; } = string.Empty;
    public string PreviewText { get; set; } = string.Empty;
    public string HtmlBody { get; set; } = string.Empty;
    public string PlainTextBody { get; set; } = string.Empty;
    public Dictionary<string, string>? MergeTags { get; set; }
    public bool IncludeUnsubscribeLink { get; set; } = true;
}

public class AdminEmailSendResultDto
{
    public int RecipientCount { get; set; }
    public int SentCount { get; set; }
    public int SkippedCount { get; set; }
    public int FailedCount { get; set; }
    public List<string> FailedEmails { get; set; } = new();
    public string Message { get; set; } = string.Empty;
}

public class NewsletterSubscriberDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Preferences { get; set; } = string.Empty;
    public DateTime ConsentAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UnsubscribedAt { get; set; }
    public DateTime? LastEmailSentAt { get; set; }
    public int SentCount { get; set; }
    public string Note { get; set; } = string.Empty;
}

public class AdminNewsletterSubscriberUpsertDto
{
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Source { get; set; } = "admin";
    public string Status { get; set; } = "Subscribed";
    public string Preferences { get; set; } = "quote,promotion,newsletter";
    public string Note { get; set; } = string.Empty;
}

public class UpdateSubscriberStatusDto
{
    public string Status { get; set; } = "Subscribed";
}

public class EmailMarketingOverviewDto
{
    public int SubscriberCount { get; set; }
    public int UnsubscribedCount { get; set; }
    public int BouncedCount { get; set; }
    public int CampaignCount { get; set; }
    public int TemplateCount { get; set; }
    public int AutomationCount { get; set; }
    public int QueuedCount { get; set; }
    public int SentCount { get; set; }
    public int FailedCount { get; set; }
    public int OpenCount { get; set; }
    public int ClickCount { get; set; }
    public decimal OpenRate { get; set; }
    public decimal ClickRate { get; set; }
}

public class EmailTemplateDto
{
    public Guid Id { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string PreviewText { get; set; } = string.Empty;
    public string HtmlBody { get; set; } = string.Empty;
    public string PlainTextBody { get; set; } = string.Empty;
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class EmailTemplateUpsertDto
{
    public Guid? Id { get; set; }
    public string Key { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "newsletter";
    public string Subject { get; set; } = string.Empty;
    public string PreviewText { get; set; } = string.Empty;
    public string HtmlBody { get; set; } = string.Empty;
    public string PlainTextBody { get; set; } = string.Empty;
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;
}

public class EmailCampaignDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string PreviewText { get; set; } = string.Empty;
    public Guid? TemplateId { get; set; }
    public string TemplateName { get; set; } = string.Empty;
    public string Segment { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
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
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class EmailCampaignUpsertDto
{
    public Guid? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string PreviewText { get; set; } = string.Empty;
    public Guid? TemplateId { get; set; }
    public string Segment { get; set; } = "subscribers";
    public string Status { get; set; } = "Draft";
    public DateTime? ScheduledAt { get; set; }
    public bool AbTestEnabled { get; set; }
    public string VariantASubject { get; set; } = string.Empty;
    public string VariantBSubject { get; set; } = string.Empty;
}

public class EmailQueueItemDto
{
    public Guid Id { get; set; }
    public Guid? CampaignId { get; set; }
    public string CampaignName { get; set; } = string.Empty;
    public Guid? TemplateId { get; set; }
    public string RecipientEmail { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime? ScheduledAt { get; set; }
    public DateTime? SentAt { get; set; }
    public int AttemptCount { get; set; }
    public string LastError { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class EmailAutomationWorkflowDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Trigger { get; set; } = string.Empty;
    public string Segment { get; set; } = string.Empty;
    public int DelayMinutes { get; set; }
    public Guid? TemplateId { get; set; }
    public string TemplateName { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTime? LastRunAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class EmailAutomationWorkflowUpsertDto
{
    public Guid? Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Trigger { get; set; } = "new_subscriber";
    public string Segment { get; set; } = "subscribers";
    public int DelayMinutes { get; set; }
    public Guid? TemplateId { get; set; }
    public bool IsActive { get; set; } = true;
}

public class EmailTrackingEventDto
{
    public Guid Id { get; set; }
    public Guid? CampaignId { get; set; }
    public Guid? QueueItemId { get; set; }
    public Guid? SubscriberId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string EventType { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string UserAgent { get; set; } = string.Empty;
    public string IpAddress { get; set; } = string.Empty;
    public DateTime OccurredAt { get; set; }
}
