using KingCommerce.API.Data;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[HasPermission("analytics.view")]
[Route("api/admin/analytics")]
public class AdminAnalyticsController : ControllerBase
{
    private static readonly OrderStatus[] RevenueStatuses =
    [
        OrderStatus.Paid,
        OrderStatus.Processing,
        OrderStatus.Shipping,
        OrderStatus.Completed
    ];

    private readonly ApplicationDbContext _context;
    private readonly IMemoryCache _cache;

    public AdminAnalyticsController(ApplicationDbContext context, IMemoryCache cache)
    {
        _context = context;
        _cache = cache;
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview([FromQuery] int days = 30)
    {
        days = Math.Clamp(days, 7, 365);
        var cacheKey = $"admin-analytics-overview-v2-{days}";

        var payload = await _cache.GetOrCreateAsync(cacheKey, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(3);

            var now = DateTime.UtcNow;
            var start = now.Date.AddDays(-(days - 1));
            var previousStart = start.AddDays(-days);
            var activeCartCutoff = now.AddHours(-2);

            var orders = await _context.Orders
                .AsNoTracking()
                .Where(x => x.CreatedAt >= previousStart)
                .Select(x => new
                {
                    x.Id,
                    x.CreatedAt,
                    x.TotalAmount,
                    x.SubTotal,
                    x.DiscountAmount,
                    x.Status,
                    x.PaymentStatus,
                    x.CustomerName,
                    x.CustomerPhone,
                    x.CustomerEmail,
                    x.VoucherCode,
                    x.PaymentMethod,
                    x.ShippingMethod
                })
                .ToListAsync();

            var currentOrders = orders.Where(x => x.CreatedAt >= start).ToList();
            var previousOrders = orders.Where(x => x.CreatedAt < start).ToList();
            var revenueOrders = currentOrders.Where(x => IsRevenueOrder(x.Status, x.PaymentStatus)).ToList();
            var previousRevenueOrders = previousOrders.Where(x => IsRevenueOrder(x.Status, x.PaymentStatus)).ToList();

            var totalRevenue = revenueOrders.Sum(x => x.TotalAmount);
            var previousRevenue = previousRevenueOrders.Sum(x => x.TotalAmount);
            var totalOrders = currentOrders.Count;
            var previousOrderCount = previousOrders.Count;
            var averageOrderValue = revenueOrders.Count == 0 ? 0 : totalRevenue / revenueOrders.Count;

            var customerGroups = revenueOrders
                .Where(x => !string.IsNullOrWhiteSpace(CustomerKey(x.CustomerEmail, x.CustomerPhone)))
                .GroupBy(x => CustomerKey(x.CustomerEmail, x.CustomerPhone))
                .ToList();

            var repeatCustomerCount = customerGroups.Count(x => x.Count() > 1);
            var activeCustomers = customerGroups.Count;
            var repeatCustomerRate = activeCustomers == 0 ? 0 : Math.Round((decimal)repeatCustomerCount / activeCustomers * 100, 2);

            var newCustomers = await _context.Users
                .AsNoTracking()
                .CountAsync(x => x.CreatedAt >= start);

            var totalProducts = await _context.Products.AsNoTracking().CountAsync();
            var lowStockCount = await _context.Products.AsNoTracking().CountAsync(x => x.Stock > 0 && x.Stock <= 10);
            var outOfStockCount = await _context.Products.AsNoTracking().CountAsync(x => x.Stock <= 0);
            var inventoryValue = await _context.Products.AsNoTracking().SumAsync(x => x.Price * x.Stock);

            var cartStats = await _context.Carts
                .AsNoTracking()
                .Include(x => x.Items)
                .Where(x => x.Items.Any())
                .Select(x => new
                {
                    x.Id,
                    x.CreatedAt,
                    x.UpdatedAt,
                    Value = x.Items.Sum(i => i.Price * i.Quantity),
                    Quantity = x.Items.Sum(i => i.Quantity)
                })
                .ToListAsync();

            var activeCarts = cartStats.Where(x => (x.UpdatedAt ?? x.CreatedAt) >= start).ToList();
            var abandonedCarts = activeCarts.Where(x => (x.UpdatedAt ?? x.CreatedAt) < activeCartCutoff).ToList();
            var abandonedCartRate = activeCarts.Count == 0 ? 0 : Math.Round((decimal)abandonedCarts.Count / activeCarts.Count * 100, 2);

            var soldQuantity = await _context.OrderItems
                .AsNoTracking()
                .Include(x => x.Order)
                .Where(x => x.Order.CreatedAt >= start && RevenueStatuses.Contains(x.Order.Status))
                .SumAsync(x => (int?)x.Quantity) ?? 0;

            var availableStock = await _context.Products.AsNoTracking().SumAsync(x => (int?)x.Stock) ?? 0;
            var stockTurnoverRate = availableStock <= 0 ? soldQuantity : Math.Round((decimal)soldQuantity / Math.Max(1, availableStock), 2);
            var carryingCost = Math.Round(inventoryValue * 0.02m, 0);
            var dailyRevenueAverage = days == 0 ? 0 : totalRevenue / days;

            return new
            {
                period = new { days, startDate = start, endDate = now },
                kpis = new
                {
                    totalRevenue,
                    revenueGrowthPercent = PercentChange(totalRevenue, previousRevenue),
                    totalOrders,
                    orderGrowthPercent = PercentChange(totalOrders, previousOrderCount),
                    averageOrderValue,
                    activeCustomers,
                    newCustomers,
                    repeatCustomerCount,
                    repeatCustomerRate,
                    totalProducts,
                    lowStockCount,
                    outOfStockCount,
                    inventoryValue,
                    stockTurnoverRate,
                    carryingCost,
                    abandonedCartRate,
                    abandonedCartValue = abandonedCarts.Sum(x => x.Value),
                    conversionRate = activeCarts.Count == 0 ? 0 : Math.Round((decimal)revenueOrders.Count / activeCarts.Count * 100, 2)
                },
                orderStatus = currentOrders
                    .GroupBy(x => x.Status.ToString())
                    .Select(x => new { status = x.Key, count = x.Count() })
                    .OrderByDescending(x => x.count),
                salesTrend = Enumerable.Range(0, days)
                    .Select(offset =>
                    {
                        var date = start.AddDays(offset);
                        var dayOrders = currentOrders.Where(x => x.CreatedAt.Date == date).ToList();
                        var dayRevenueOrders = dayOrders.Where(x => IsRevenueOrder(x.Status, x.PaymentStatus)).ToList();
                        return new
                        {
                            date = date.ToString("dd/MM"),
                            rawDate = date,
                            revenue = dayRevenueOrders.Sum(x => x.TotalAmount),
                            orders = dayOrders.Count,
                            aov = dayRevenueOrders.Count == 0 ? 0 : dayRevenueOrders.Sum(x => x.TotalAmount) / dayRevenueOrders.Count
                        };
                    }),
                salesForecast = Enumerable.Range(1, 14)
                    .Select(offset => new
                    {
                        date = now.Date.AddDays(offset).ToString("dd/MM"),
                        forecastRevenue = Math.Round(dailyRevenueAverage * (1 + Math.Min(offset, 10) * 0.006m), 0),
                        confidence = Math.Max(62, 88 - offset)
                    }),
                topCustomers = customerGroups
                    .Select(x => new
                    {
                        customerKey = x.Key,
                        name = x.OrderByDescending(o => o.CreatedAt).First().CustomerName,
                        email = x.OrderByDescending(o => o.CreatedAt).First().CustomerEmail,
                        phone = x.OrderByDescending(o => o.CreatedAt).First().CustomerPhone,
                        orderCount = x.Count(),
                        revenue = x.Sum(o => o.TotalAmount),
                        lastOrderAt = x.Max(o => o.CreatedAt)
                    })
                    .OrderByDescending(x => x.revenue)
                    .Take(10),
                topProducts = await GetTopProducts(start),
                slowMovingProducts = await GetSlowMovingProducts(start),
                stockoutsAnalysis = await GetStockoutsAnalysis(),
                revenueByCategory = await GetRevenueByCategory(start),
                revenueByBrand = await GetRevenueByBrand(start),
                inventoryAlerts = await GetInventoryAlerts(),
                inventorySummary = new
                {
                    soldQuantity,
                    availableStock,
                    stockTurnoverRate,
                    carryingCost,
                    slowMovingCount = await CountSlowMovingProducts(start),
                    stockoutCount = outOfStockCount
                },
                marketing = new
                {
                    campaignRoi = await GetCampaignRoi(start, revenueOrders),
                    trafficSources = GetTrafficSources(currentOrders),
                    conversionFunnel = new[]
                    {
                        new { stage = "Giỏ hàng có sản phẩm", count = activeCarts.Count, rate = 100m },
                        new { stage = "Đơn hàng được tạo", count = currentOrders.Count, rate = Rate(currentOrders.Count, activeCarts.Count) },
                        new { stage = "Đơn có doanh thu", count = revenueOrders.Count, rate = Rate(revenueOrders.Count, activeCarts.Count) },
                        new { stage = "Khách quay lại", count = repeatCustomerCount, rate = Rate(repeatCustomerCount, activeCustomers) }
                    },
                    emailPerformance = await GetEmailPerformance(start),
                    abandonedCart = new
                    {
                        carts = abandonedCarts.Count,
                        rate = abandonedCartRate,
                        value = abandonedCarts.Sum(x => x.Value),
                        averageValue = abandonedCarts.Count == 0 ? 0 : abandonedCarts.Average(x => x.Value)
                    }
                },
                customReports = new
                {
                    availableDimensions = new[] { "Ngày", "Danh mục", "Thương hiệu", "Sản phẩm", "Khách hàng", "Chiến dịch", "Trạng thái đơn" },
                    availableMetrics = new[] { "Doanh thu", "Đơn hàng", "Số lượng bán", "AOV", "Tồn kho", "ROI", "Tỉ lệ chuyển đổi" },
                    widgets = new[]
                    {
                        new { key = "sales-trend", title = "Xu hướng doanh thu", type = "line" },
                        new { key = "category-revenue", title = "Doanh thu danh mục", type = "bar" },
                        new { key = "top-products", title = "Sản phẩm bán chạy", type = "table" },
                        new { key = "marketing-funnel", title = "Conversion funnel", type = "funnel" }
                    },
                    schedules = new[]
                    {
                        new { name = "Báo cáo doanh thu ngày", frequency = "Daily", channel = "Email", status = "Ready" },
                        new { name = "Báo cáo tồn kho tuần", frequency = "Weekly", channel = "Email", status = "Ready" },
                        new { name = "Báo cáo marketing tháng", frequency = "Monthly", channel = "Email", status = "Ready" }
                    }
                }
            };
        });

        return Ok(payload);
    }

    private async Task<List<object>> GetTopProducts(DateTime start)
    {
        var items = await _context.OrderItems
            .AsNoTracking()
            .Include(x => x.Order)
            .Where(x => x.Order.CreatedAt >= start && RevenueStatuses.Contains(x.Order.Status))
            .GroupBy(x => new { x.ProductId, x.ProductName })
            .Select(x => new
            {
                productId = x.Key.ProductId,
                name = x.Key.ProductName,
                quantity = x.Sum(i => i.Quantity),
                revenue = x.Sum(i => i.TotalPrice)
            })
            .OrderByDescending(x => x.revenue)
            .Take(10)
            .ToListAsync();

        return items.Cast<object>().ToList();
    }

    private async Task<List<object>> GetSlowMovingProducts(DateTime start)
    {
        var soldProductIds = await _context.OrderItems
            .AsNoTracking()
            .Include(x => x.Order)
            .Where(x => x.Order.CreatedAt >= start)
            .Select(x => x.ProductId)
            .Distinct()
            .ToListAsync();

        var items = await _context.Products
            .AsNoTracking()
            .Where(x => x.Stock > 0 && !soldProductIds.Contains(x.Id))
            .OrderByDescending(x => x.Stock * x.Price)
            .Take(10)
            .Select(x => new
            {
                productId = x.Id,
                name = x.Name,
                stock = x.Stock,
                inventoryValue = x.Price * x.Stock,
                daysWithoutSale = EF.Functions.DateDiffDay(x.UpdatedAt ?? x.CreatedAt, DateTime.UtcNow)
            })
            .ToListAsync();

        return items.Cast<object>().ToList();
    }

    private async Task<int> CountSlowMovingProducts(DateTime start)
    {
        var soldProductIds = await _context.OrderItems
            .AsNoTracking()
            .Include(x => x.Order)
            .Where(x => x.Order.CreatedAt >= start)
            .Select(x => x.ProductId)
            .Distinct()
            .ToListAsync();

        return await _context.Products.AsNoTracking().CountAsync(x => x.Stock > 0 && !soldProductIds.Contains(x.Id));
    }

    private async Task<List<object>> GetStockoutsAnalysis()
    {
        var items = await _context.Products
            .AsNoTracking()
            .Where(x => x.Stock <= 0)
            .OrderByDescending(x => x.SoldCount)
            .Take(10)
            .Select(x => new
            {
                productId = x.Id,
                name = x.Name,
                soldCount = x.SoldCount,
                lostRevenueEstimate = x.Price * Math.Max(1, Math.Min(x.SoldCount, 10)),
                level = x.SoldCount >= 20 ? "high" : x.SoldCount >= 5 ? "medium" : "low"
            })
            .ToListAsync();

        return items.Cast<object>().ToList();
    }

    private async Task<List<object>> GetRevenueByCategory(DateTime start)
    {
        var items = await _context.OrderItems
            .AsNoTracking()
            .Include(x => x.Order)
            .Include(x => x.Product).ThenInclude(x => x.Category)
            .Where(x => x.Order.CreatedAt >= start && RevenueStatuses.Contains(x.Order.Status))
            .GroupBy(x => x.Product.Category.Name)
            .Select(x => new { name = x.Key, revenue = x.Sum(i => i.TotalPrice), quantity = x.Sum(i => i.Quantity) })
            .OrderByDescending(x => x.revenue)
            .Take(10)
            .ToListAsync();

        return items.Cast<object>().ToList();
    }

    private async Task<List<object>> GetRevenueByBrand(DateTime start)
    {
        var items = await _context.OrderItems
            .AsNoTracking()
            .Include(x => x.Order)
            .Include(x => x.Product).ThenInclude(x => x.Brand)
            .Where(x => x.Order.CreatedAt >= start && RevenueStatuses.Contains(x.Order.Status))
            .GroupBy(x => x.Product.Brand.Name)
            .Select(x => new { name = x.Key, revenue = x.Sum(i => i.TotalPrice), quantity = x.Sum(i => i.Quantity) })
            .OrderByDescending(x => x.revenue)
            .Take(10)
            .ToListAsync();

        return items.Cast<object>().ToList();
    }

    private async Task<List<object>> GetInventoryAlerts()
    {
        var items = await _context.Products
            .AsNoTracking()
            .Where(x => x.Stock <= 10)
            .OrderBy(x => x.Stock)
            .ThenByDescending(x => x.SoldCount)
            .Take(12)
            .Select(x => new
            {
                productId = x.Id,
                name = x.Name,
                stock = x.Stock,
                level = x.Stock <= 0 ? "out" : x.Stock <= 5 ? "critical" : "warning"
            })
            .ToListAsync();

        return items.Cast<object>().ToList();
    }

    private async Task<List<object>> GetCampaignRoi(DateTime start, IEnumerable<dynamic> revenueOrders)
    {
        var campaigns = await _context.MarketingCampaigns
            .AsNoTracking()
            .Where(x => x.CreatedAt >= start || (x.StartDate <= DateTime.UtcNow && x.EndDate >= start))
            .OrderByDescending(x => x.CreatedAt)
            .Take(12)
            .ToListAsync();

        var revenueOrdersList = revenueOrders.ToList();
        return campaigns.Select(campaign =>
        {
            var matchedOrders = revenueOrdersList
                .Where(order => !string.IsNullOrWhiteSpace(campaign.VoucherCode)
                    && string.Equals((string)order.VoucherCode, campaign.VoucherCode, StringComparison.OrdinalIgnoreCase))
                .ToList();
            var revenue = matchedOrders.Sum(order => (decimal)order.TotalAmount);
            var discountCost = matchedOrders.Sum(order => (decimal)order.DiscountAmount);
            var estimatedCost = Math.Max(discountCost, revenue * campaign.DiscountPercent / 100m * 0.35m);
            var roi = estimatedCost <= 0 ? (revenue > 0 ? 100 : 0) : Math.Round((revenue - estimatedCost) / estimatedCost * 100, 2);

            return (object)new
            {
                campaignId = campaign.Id,
                name = campaign.Name,
                voucherCode = campaign.VoucherCode,
                revenue,
                cost = Math.Round(estimatedCost, 0),
                roi,
                orders = matchedOrders.Count,
                status = campaign.IsActive ? "Active" : "Inactive"
            };
        }).ToList();
    }

    private static List<object> GetTrafficSources(IEnumerable<dynamic> orders)
    {
        var items = orders
            .GroupBy(order => ResolveTrafficSource((string)order.PaymentMethod, (string)order.ShippingMethod, (string)order.VoucherCode))
            .Select(group => new
            {
                source = group.Key,
                orders = group.Count(),
                revenue = group.Sum(order => (decimal)order.TotalAmount),
                conversionShare = 0m
            })
            .OrderByDescending(x => x.revenue)
            .ToList();

        var totalOrders = Math.Max(1, items.Sum(x => x.orders));
        return items
            .Select(x => (object)new
            {
                x.source,
                x.orders,
                x.revenue,
                conversionShare = Math.Round((decimal)x.orders / totalOrders * 100, 2)
            })
            .ToList();
    }

    private async Task<List<object>> GetEmailPerformance(DateTime start)
    {
        var campaigns = await _context.EmailCampaigns
            .AsNoTracking()
            .Where(x => x.CreatedAt >= start || x.SentAt >= start)
            .OrderByDescending(x => x.SentAt ?? x.CreatedAt)
            .Take(10)
            .Select(x => new
            {
                campaignId = x.Id,
                name = x.Name,
                subject = x.Subject,
                sent = x.SentCount,
                opens = x.OpenCount,
                clicks = x.ClickCount,
                openRate = x.SentCount == 0 ? 0 : Math.Round((decimal)x.OpenCount / x.SentCount * 100, 2),
                clickRate = x.SentCount == 0 ? 0 : Math.Round((decimal)x.ClickCount / x.SentCount * 100, 2),
                status = x.Status
            })
            .ToListAsync();

        return campaigns.Cast<object>().ToList();
    }

    private static bool IsRevenueOrder(OrderStatus status, PaymentStatus paymentStatus)
    {
        return RevenueStatuses.Contains(status) || paymentStatus == PaymentStatus.Paid;
    }

    private static string CustomerKey(string email, string phone)
    {
        if (!string.IsNullOrWhiteSpace(email))
            return email.Trim().ToLowerInvariant();
        return phone.Trim().ToLowerInvariant();
    }

    private static string ResolveTrafficSource(string paymentMethod, string shippingMethod, string voucherCode)
    {
        if (!string.IsNullOrWhiteSpace(voucherCode)) return "Khuyến mãi / Voucher";
        if ((paymentMethod ?? string.Empty).Contains("zalo", StringComparison.OrdinalIgnoreCase)) return "Zalo";
        if ((shippingMethod ?? string.Empty).Contains("chat", StringComparison.OrdinalIgnoreCase)) return "Chat bán hàng";
        if ((paymentMethod ?? string.Empty).Contains("cod", StringComparison.OrdinalIgnoreCase)) return "Website COD";
        if ((paymentMethod ?? string.Empty).Contains("bank", StringComparison.OrdinalIgnoreCase)) return "Website chuyển khoản";
        return "Website trực tiếp";
    }

    private static decimal Rate(int current, int total)
    {
        if (total <= 0) return 0;
        return Math.Round((decimal)current / total * 100, 2);
    }

    private static decimal PercentChange(decimal current, decimal previous)
    {
        if (previous == 0) return current == 0 ? 0 : 100;
        return Math.Round((current - previous) / previous * 100, 2);
    }

    private static decimal PercentChange(int current, int previous)
    {
        if (previous == 0) return current == 0 ? 0 : 100;
        return Math.Round((decimal)(current - previous) / previous * 100, 2);
    }
}
