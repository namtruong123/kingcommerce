using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text.Json;

namespace KingCommerce.API.Controllers;

[Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales")]
[ApiController]
[Route("api/admin/customers")]
public class AdminCustomersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminCustomersController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<List<AdminCustomerDto>>> GetCustomers()
    {
        var orders = await _context.Orders
            .Include(x => x.User)
            .AsNoTracking()
            .Where(x => !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        var customers = orders
            .GroupBy(GetCustomerKey)
            .Select(group =>
            {
                var latest = group.OrderByDescending(x => x.CreatedAt).First();
                var completedOrders = group.Count(x => x.Status == OrderStatus.Completed);

                return new AdminCustomerDto
                {
                    Id = group.Key,
                    UserId = latest.UserId,
                    Type = latest.UserId.HasValue ? "Member" : "Guest",
                    Name = FirstNonEmpty(latest.User?.FullName, latest.CustomerName, "Khách vãng lai"),
                    Phone = FirstNonEmpty(latest.User?.PhoneNumber, latest.CustomerPhone),
                    Email = FirstNonEmpty(latest.User?.Email, latest.CustomerEmail),
                    CompanyName = latest.CompanyName,
                    LastAddress = latest.ShippingAddress,
                    OrderCount = group.Count(),
                    CompletedOrderCount = completedOrders,
                    TotalSpent = group.Sum(x => x.TotalAmount),
                    LastOrderCode = latest.OrderCode,
                    LastOrderAt = latest.CreatedAt
                };
            })
            .OrderByDescending(x => x.LastOrderAt)
            .ToList();

        return Ok(customers);
    }

    [HttpGet("crm")]
    public async Task<ActionResult<List<AdminCustomerCrmDto>>> GetCrmProfiles()
    {
        var profiles = await _context.CrmCustomerProfiles
            .Include(x => x.Activities.OrderByDescending(a => a.CreatedAt).Take(20))
            .AsNoTracking()
            .OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt)
            .ToListAsync();

        return Ok(profiles.Select(ToCrmDto).ToList());
    }

    [HttpPut("crm")]
    public async Task<ActionResult<AdminCustomerCrmDto>> UpsertCrmProfile(AdminCustomerCrmUpsertDto dto)
    {
        var customerKey = dto.CustomerKey.Trim();
        if (string.IsNullOrWhiteSpace(customerKey))
            return BadRequest("Customer key is required.");

        var profile = await _context.CrmCustomerProfiles
            .Include(x => x.Activities)
            .FirstOrDefaultAsync(x => x.CustomerKey == customerKey);

        var isNew = profile is null;
        profile ??= new CrmCustomerProfile
        {
            CustomerKey = customerKey,
            Source = "admin"
        };

        var previousStage = profile.Stage;
        var previousPriority = profile.Priority;
        var previousNote = profile.Note;

        profile.Stage = NormalizeChoice(dto.Stage, "lead");
        profile.Priority = NormalizeChoice(dto.Priority, "normal");
        profile.Owner = dto.Owner.Trim();
        profile.NextActionAt = dto.NextActionAt;
        profile.Note = dto.Note.Trim();
        profile.TagsJson = JsonSerializer.Serialize(dto.Tags.Distinct().Take(20).ToList());
        profile.LastTouchAt = dto.LastTouchAt ?? DateTime.UtcNow;
        profile.ExpectedValue = dto.ExpectedValue;
        profile.UpdatedAt = DateTime.UtcNow;

        if (isNew)
        {
            _context.CrmCustomerProfiles.Add(profile);
            profile.Activities.Add(CreateActivity("created", "Tạo hồ sơ CRM", "Hồ sơ chăm sóc khách hàng được tạo."));
        }
        else if (previousStage != profile.Stage || previousPriority != profile.Priority)
        {
            profile.Activities.Add(CreateActivity("pipeline", "Cập nhật pipeline", $"Giai đoạn: {previousStage} -> {profile.Stage}. Ưu tiên: {previousPriority} -> {profile.Priority}."));
        }
        else if (previousNote != profile.Note)
        {
            profile.Activities.Add(CreateActivity("note", "Cập nhật ghi chú", string.IsNullOrWhiteSpace(profile.Note) ? "Đã xóa ghi chú." : profile.Note));
        }

        await _context.SaveChangesAsync();

        var updated = await _context.CrmCustomerProfiles
            .Include(x => x.Activities.OrderByDescending(a => a.CreatedAt).Take(20))
            .AsNoTracking()
            .FirstAsync(x => x.CustomerKey == customerKey);

        return Ok(ToCrmDto(updated));
    }

    [HttpPost("crm/{profileId:guid}/activities")]
    public async Task<ActionResult<AdminCrmActivityDto>> AddCrmActivity(Guid profileId, AdminCrmActivityUpsertDto dto)
    {
        var profile = await _context.CrmCustomerProfiles.FirstOrDefaultAsync(x => x.Id == profileId);
        if (profile is null)
            return NotFound();

        var activity = CreateActivity(
            NormalizeChoice(dto.Type, "note"),
            dto.Title.Trim(),
            dto.Description.Trim(),
            dto.DueAt);

        activity.CrmCustomerProfileId = profile.Id;
        _context.CrmActivities.Add(activity);
        profile.LastTouchAt = DateTime.UtcNow;
        profile.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(ToActivityDto(activity));
    }

    [HttpPatch("crm/activities/{activityId:guid}/complete")]
    public async Task<IActionResult> CompleteCrmActivity(Guid activityId)
    {
        var activity = await _context.CrmActivities.FirstOrDefaultAsync(x => x.Id == activityId);
        if (activity is null)
            return NotFound();

        activity.CompletedAt = DateTime.UtcNow;
        activity.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private static string GetCustomerKey(Entities.Order order)
    {
        if (order.UserId.HasValue)
            return $"user:{order.UserId.Value}";

        var email = order.CustomerEmail.Trim().ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(email))
            return $"email:{email}";

        var phone = NormalizePhone(order.CustomerPhone);
        if (!string.IsNullOrWhiteSpace(phone))
            return $"phone:{phone}";

        return $"order:{order.Id}";
    }

    private static string NormalizePhone(string value)
    {
        return new string(value.Where(char.IsDigit).ToArray());
    }

    private static string FirstNonEmpty(params string?[] values)
    {
        return values.FirstOrDefault(value => !string.IsNullOrWhiteSpace(value))?.Trim() ?? string.Empty;
    }

    private CrmActivity CreateActivity(string type, string title, string description, DateTime? dueAt = null)
    {
        Guid? userId = null;
        var userIdText = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (Guid.TryParse(userIdText, out var parsedUserId))
            userId = parsedUserId;

        return new CrmActivity
        {
            Type = type,
            Title = string.IsNullOrWhiteSpace(title) ? "Hoạt động CRM" : title,
            Description = description,
            DueAt = dueAt,
            CreatedByUserId = userId
        };
    }

    private static string NormalizeChoice(string value, string fallback)
    {
        return string.IsNullOrWhiteSpace(value) ? fallback : value.Trim();
    }

    private static AdminCustomerCrmDto ToCrmDto(CrmCustomerProfile profile)
    {
        return new AdminCustomerCrmDto
        {
            Id = profile.Id,
            CustomerKey = profile.CustomerKey,
            Stage = profile.Stage,
            Priority = profile.Priority,
            Owner = profile.Owner,
            NextActionAt = profile.NextActionAt,
            Note = profile.Note,
            Tags = DeserializeTags(profile.TagsJson),
            LastTouchAt = profile.LastTouchAt,
            Source = profile.Source,
            ExpectedValue = profile.ExpectedValue,
            Activities = profile.Activities
                .OrderByDescending(x => x.CreatedAt)
                .Select(ToActivityDto)
                .ToList()
        };
    }

    private static AdminCrmActivityDto ToActivityDto(CrmActivity activity)
    {
        return new AdminCrmActivityDto
        {
            Id = activity.Id,
            Type = activity.Type,
            Title = activity.Title,
            Description = activity.Description,
            DueAt = activity.DueAt,
            CompletedAt = activity.CompletedAt,
            CreatedAt = activity.CreatedAt
        };
    }

    private static List<string> DeserializeTags(string tagsJson)
    {
        try
        {
            return JsonSerializer.Deserialize<List<string>>(tagsJson) ?? new List<string>();
        }
        catch
        {
            return new List<string>();
        }
    }
}

public class AdminCustomerDto
{
    public string Id { get; set; } = string.Empty;

    public Guid? UserId { get; set; }

    public string Type { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string CompanyName { get; set; } = string.Empty;

    public string LastAddress { get; set; } = string.Empty;

    public int OrderCount { get; set; }

    public int CompletedOrderCount { get; set; }

    public decimal TotalSpent { get; set; }

    public string LastOrderCode { get; set; } = string.Empty;

    public DateTime LastOrderAt { get; set; }
}

public class AdminCustomerCrmDto
{
    public Guid Id { get; set; }

    public string CustomerKey { get; set; } = string.Empty;

    public string Stage { get; set; } = "lead";

    public string Priority { get; set; } = "normal";

    public string Owner { get; set; } = string.Empty;

    public DateTime? NextActionAt { get; set; }

    public string Note { get; set; } = string.Empty;

    public List<string> Tags { get; set; } = new();

    public DateTime? LastTouchAt { get; set; }

    public string Source { get; set; } = string.Empty;

    public decimal? ExpectedValue { get; set; }

    public List<AdminCrmActivityDto> Activities { get; set; } = new();
}

public class AdminCustomerCrmUpsertDto
{
    public string CustomerKey { get; set; } = string.Empty;

    public string Stage { get; set; } = "lead";

    public string Priority { get; set; } = "normal";

    public string Owner { get; set; } = string.Empty;

    public DateTime? NextActionAt { get; set; }

    public string Note { get; set; } = string.Empty;

    public List<string> Tags { get; set; } = new();

    public DateTime? LastTouchAt { get; set; }

    public decimal? ExpectedValue { get; set; }
}

public class AdminCrmActivityDto
{
    public Guid Id { get; set; }

    public string Type { get; set; } = string.Empty;

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public DateTime? DueAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public DateTime CreatedAt { get; set; }
}

public class AdminCrmActivityUpsertDto
{
    public string Type { get; set; } = "note";

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public DateTime? DueAt { get; set; }
}
