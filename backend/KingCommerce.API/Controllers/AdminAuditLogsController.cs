using System.Text.Json;
using KingCommerce.API.Data;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[HasPermission("report.view")]
[Route("api/admin/audit-logs")]
public class AdminAuditLogsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminAuditLogsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAuditLogs(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        [FromQuery] string? q = null,
        [FromQuery] string? action = null,
        [FromQuery] string? entityName = null,
        [FromQuery] Guid? userId = null,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 10, 100);

        var query = _context.AuditLogs
            .AsNoTracking()
            .Include(x => x.User)
            .Where(x => !x.IsDeleted);

        if (!string.IsNullOrWhiteSpace(q))
        {
            var keyword = q.Trim().ToLowerInvariant();
            query = query.Where(x =>
                x.Action.ToLower().Contains(keyword)
                || x.EntityName.ToLower().Contains(keyword)
                || x.EntityId.ToLower().Contains(keyword)
                || x.ChangedColumns.ToLower().Contains(keyword)
                || x.IpAddress.ToLower().Contains(keyword)
                || x.TraceId.ToLower().Contains(keyword)
                || (x.User != null && (x.User.FullName.ToLower().Contains(keyword) || x.User.Email.ToLower().Contains(keyword))));
        }

        if (!string.IsNullOrWhiteSpace(action) && action != "all")
        {
            query = query.Where(x => x.Action == action);
        }

        if (!string.IsNullOrWhiteSpace(entityName) && entityName != "all")
        {
            query = query.Where(x => x.EntityName == entityName);
        }

        if (userId.HasValue && userId.Value != Guid.Empty)
        {
            query = query.Where(x => x.UserId == userId.Value);
        }

        if (from.HasValue)
        {
            query = query.Where(x => x.CreatedAt >= from.Value);
        }

        if (to.HasValue)
        {
            var endDate = to.Value.Date.AddDays(1);
            query = query.Where(x => x.CreatedAt < endDate);
        }

        var totalItems = await query.CountAsync();

        var logs = await query
            .OrderByDescending(x => x.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var items = logs.Select(ToDto).ToList();

        var now = DateTime.UtcNow;
        var summaryBase = _context.AuditLogs.AsNoTracking().Where(x => !x.IsDeleted);

        var actions = await summaryBase
            .GroupBy(x => x.Action)
            .Select(x => new { value = x.Key, count = x.Count() })
            .OrderByDescending(x => x.count)
            .ToListAsync();

        var entities = await summaryBase
            .GroupBy(x => x.EntityName)
            .Select(x => new { value = x.Key, count = x.Count() })
            .OrderByDescending(x => x.count)
            .ToListAsync();

        var users = await summaryBase
            .Include(x => x.User)
            .Where(x => x.User != null)
            .GroupBy(x => new { x.UserId, x.User!.FullName, x.User.Email })
            .Select(x => new
            {
                id = x.Key.UserId,
                name = string.IsNullOrWhiteSpace(x.Key.FullName) ? x.Key.Email : x.Key.FullName,
                email = x.Key.Email,
                count = x.Count()
            })
            .OrderByDescending(x => x.count)
            .Take(50)
            .ToListAsync();

        var summary = new
        {
            total = await summaryBase.CountAsync(),
            today = await summaryBase.CountAsync(x => x.CreatedAt >= now.Date),
            last24h = await summaryBase.CountAsync(x => x.CreatedAt >= now.AddHours(-24)),
            creates = await summaryBase.CountAsync(x => x.Action == "Create"),
            updates = await summaryBase.CountAsync(x => x.Action == "Update"),
            deletes = await summaryBase.CountAsync(x => x.Action == "Delete"),
            highRisk = await summaryBase.CountAsync(x =>
                x.Action == "Delete"
                || x.EntityName == nameof(User)
                || x.EntityName == nameof(Role)
                || x.EntityName == nameof(Permission))
        };

        return Ok(new
        {
            items,
            page,
            pageSize,
            totalItems,
            totalPages = (int)Math.Ceiling((double)totalItems / pageSize),
            hasPreviousPage = page > 1,
            hasNextPage = page * pageSize < totalItems,
            summary,
            filters = new { actions, entities, users }
        });
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetAuditLog(Guid id)
    {
        var log = await _context.AuditLogs
            .AsNoTracking()
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);

        return log is null ? NotFound() : Ok(ToDto(log));
    }

    private static object ToDto(AuditLog log)
    {
        return new
        {
            log.Id,
            log.UserId,
            userName = log.User?.FullName ?? string.Empty,
            userEmail = log.User?.Email ?? string.Empty,
            log.Action,
            actionLabel = ToActionLabel(log.Action),
            severity = ResolveSeverity(log),
            log.EntityName,
            entityLabel = ToEntityLabel(log.EntityName),
            log.EntityId,
            changedColumns = SplitColumns(log.ChangedColumns),
            oldValues = ParseJson(log.OldValues),
            newValues = ParseJson(log.NewValues),
            log.IpAddress,
            log.UserAgent,
            log.TraceId,
            log.CorrelationId,
            log.CreatedAt
        };
    }

    private static string ToActionLabel(string action)
    {
        return action switch
        {
            "Create" => "Tạo mới",
            "Update" => "Cập nhật",
            "Delete" => "Xóa",
            _ => action
        };
    }

    private static string ToEntityLabel(string entityName)
    {
        return entityName switch
        {
            nameof(Product) => "Sản phẩm",
            nameof(ProductVariant) => "Phân loại sản phẩm",
            nameof(Category) => "Danh mục",
            nameof(Brand) => "Thương hiệu",
            nameof(Order) => "Đơn hàng",
            nameof(User) => "Người dùng",
            nameof(Role) => "Vai trò",
            nameof(Permission) => "Quyền",
            nameof(Banner) => "Banner",
            nameof(HomepageSection) => "Khu vực trang chủ",
            nameof(MarketingCampaign) => "Chiến dịch marketing",
            nameof(Voucher) => "Mã khuyến mãi",
            nameof(EmailCampaign) => "Chiến dịch email",
            nameof(EmailTemplate) => "Template email",
            nameof(NewsArticle) => "Tin tức",
            _ => entityName
        };
    }

    private static string ResolveSeverity(AuditLog log)
    {
        if (log.Action == "Delete") return "high";
        if (log.EntityName is nameof(User) or nameof(Role) or nameof(Permission)) return "high";
        if (log.EntityName is nameof(Order) or nameof(Product) or nameof(Voucher) or nameof(MarketingCampaign)) return "medium";
        return "low";
    }

    private static List<string> SplitColumns(string columns)
    {
        return (columns ?? string.Empty)
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Distinct()
            .ToList();
    }

    private static object? ParseJson(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        try
        {
            return JsonSerializer.Deserialize<object>(value);
        }
        catch
        {
            return value;
        }
    }
}
