using System.Security.Cryptography;
using System.Text;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
public class QuotationsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public QuotationsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales,Accountant")]
    [HttpGet("api/admin/quotations")]
    public async Task<ActionResult<List<QuotationDto>>> GetAdminQuotations([FromQuery] string? status = null)
    {
        var query = QuotationQuery();
        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(x => x.Status == status.Trim().ToLowerInvariant());

        var items = await query.OrderByDescending(x => x.CreatedAt).Take(200).ToListAsync();
        foreach (var quote in items)
            ApplyExpiredStatus(quote);

        return items.Select(ToDto).ToList();
    }

    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales,Accountant")]
    [HttpGet("api/admin/quotations/{id:guid}")]
    public async Task<ActionResult<QuotationDto>> GetAdminQuotation(Guid id)
    {
        var quote = await QuotationQuery().FirstOrDefaultAsync(x => x.Id == id);
        return quote is null ? NotFound() : ToDto(quote);
    }

    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales,Accountant")]
    [HttpPost("api/admin/quotations")]
    public async Task<ActionResult<QuotationDto>> SaveQuotation(QuotationUpsertDto dto)
    {
        var quote = new Quotation
        {
            Id = Guid.NewGuid(),
            QuoteCode = await NextQuoteCodeAsync(),
            PublicToken = CreatePublicToken(),
            CreatedAt = DateTime.UtcNow
        };

        await ApplyQuotationDtoAsync(quote, dto);
        _context.Quotations.Add(quote);
        await _context.SaveChangesAsync();
        return Ok(ToDto(quote));
    }

    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales,Accountant")]
    [HttpPut("api/admin/quotations/{id:guid}")]
    public async Task<ActionResult<QuotationDto>> UpdateQuotation(Guid id, QuotationUpsertDto dto)
    {
        var quote = await _context.Quotations
            .Include(x => x.Items)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (quote is null)
            return NotFound();

        _context.QuotationItems.RemoveRange(quote.Items);
        quote.Items.Clear();
        await ApplyQuotationDtoAsync(quote, dto);
        quote.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return Ok(ToDto(await QuotationQuery().FirstAsync(x => x.Id == id)));
    }

    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales,Accountant")]
    [HttpPost("api/admin/quotations/{id:guid}/send")]
    public async Task<ActionResult<QuotationDto>> MarkSent(Guid id)
    {
        var quote = await QuotationQuery(false).FirstOrDefaultAsync(x => x.Id == id);
        if (quote is null) return NotFound();
        quote.Status = "sent";
        quote.SentAt = DateTime.UtcNow;
        quote.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return ToDto(await QuotationQuery().FirstAsync(x => x.Id == id));
    }

    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales,Accountant")]
    [HttpPost("api/admin/quotations/{id:guid}/approve")]
    public async Task<ActionResult<QuotationDto>> Approve(Guid id)
    {
        var quote = await QuotationQuery(false).FirstOrDefaultAsync(x => x.Id == id);
        if (quote is null) return NotFound();
        quote.Status = "approved";
        quote.ApprovedAt = DateTime.UtcNow;
        quote.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return ToDto(await QuotationQuery().FirstAsync(x => x.Id == id));
    }

    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Sales,Accountant")]
    [HttpPost("api/admin/quotations/{id:guid}/convert-order")]
    public async Task<ActionResult<object>> ConvertToOrder(Guid id)
    {
        var quote = await QuotationQuery(false).FirstOrDefaultAsync(x => x.Id == id);
        if (quote is null) return NotFound();
        if (quote.ConvertedOrderId.HasValue) return BadRequest("Quotation already converted.");

        var order = new Order
        {
            Id = Guid.NewGuid(),
            OrderCode = $"QO{DateTime.UtcNow:yyMMddHHmmss}",
            CustomerName = quote.CustomerName,
            CustomerPhone = quote.CustomerPhone,
            CustomerEmail = quote.CustomerEmail,
            CompanyName = quote.CompanyName,
            ShippingAddress = quote.ShippingAddress,
            TaxCode = quote.TaxCode,
            NeedInvoice = !string.IsNullOrWhiteSpace(quote.TaxCode) || quote.VatAmount > 0,
            CustomerNote = $"Converted from quotation {quote.QuoteCode}. {quote.Note}".Trim(),
            PaymentMethod = "quote",
            ShippingMethod = "quotation",
            OrderSource = "quotation",
            OrderIntent = "quote",
            SubTotal = quote.SubTotal,
            ShippingFee = quote.ShippingFee,
            DiscountAmount = quote.DiscountAmount,
            TotalAmount = quote.TotalAmount,
            Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Pending,
            CreatedAt = DateTime.UtcNow,
            Items = quote.Items.Select(item => new OrderItem
            {
                Id = Guid.NewGuid(),
                ProductId = item.ProductId ?? Guid.Empty,
                ProductVariantId = item.ProductVariantId,
                ProductName = item.ProductName,
                ProductCode = item.ProductCode,
                Thumbnail = item.Thumbnail,
                Price = item.UnitPrice,
                Quantity = item.Quantity,
                TotalPrice = item.LineTotal
            }).ToList()
        };

        if (order.Items.Any(x => x.ProductId == Guid.Empty))
            return BadRequest("Quotation contains custom item without product id. Please link product before converting.");

        _context.Orders.Add(order);
        quote.ConvertedOrderId = order.Id;
        quote.Status = "approved";
        quote.ApprovedAt ??= DateTime.UtcNow;
        quote.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return Ok(new { orderId = order.Id, orderCode = order.OrderCode });
    }

    [HttpGet("api/quotations/{token}")]
    public async Task<ActionResult<QuotationDto>> GetPublicQuotation(string token)
    {
        var quote = await QuotationQuery(false).FirstOrDefaultAsync(x => x.PublicToken == token);
        if (quote is null) return NotFound();

        quote.ViewCount++;
        quote.ViewedAt ??= DateTime.UtcNow;
        if (quote.Status == "sent")
            quote.Status = "viewed";
        ApplyExpiredStatus(quote);
        quote.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return ToDto(quote);
    }

    [HttpPost("api/quotations/{token}/approve")]
    public async Task<ActionResult<QuotationDto>> ApprovePublicQuotation(string token)
    {
        var quote = await QuotationQuery(false).FirstOrDefaultAsync(x => x.PublicToken == token);
        if (quote is null) return NotFound();

        ApplyExpiredStatus(quote);
        if (quote.Status == "expired")
            return BadRequest("Quotation expired.");

        quote.Status = "approved";
        quote.ApprovedAt ??= DateTime.UtcNow;
        quote.ViewedAt ??= DateTime.UtcNow;
        quote.ViewCount++;
        quote.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return ToDto(quote);
    }

    [HttpGet("api/quotations/{token}/print")]
    public async Task<IActionResult> PrintQuotation(string token)
    {
        var quote = await QuotationQuery().FirstOrDefaultAsync(x => x.PublicToken == token);
        if (quote is null) return NotFound();
        return Content(BuildPrintableHtmlSafe(quote), "text/html; charset=utf-8");
    }

    private IQueryable<Quotation> QuotationQuery(bool noTracking = true)
    {
        var query = _context.Quotations
            .Include(x => x.Items)
            .AsQueryable();

        return noTracking ? query.AsNoTracking() : query;
    }

    private async Task ApplyQuotationDtoAsync(Quotation quote, QuotationUpsertDto dto)
    {
        quote.CustomerName = dto.CustomerName.Trim();
        quote.CustomerPhone = dto.CustomerPhone.Trim();
        quote.CustomerEmail = dto.CustomerEmail.Trim();
        quote.CompanyName = dto.CompanyName.Trim();
        quote.TaxCode = dto.TaxCode.Trim();
        quote.BillingAddress = dto.BillingAddress.Trim();
        quote.ShippingAddress = dto.ShippingAddress.Trim();
        quote.Note = dto.Note.Trim();
        quote.TemplateType = NormalizeTemplate(dto.TemplateType);
        quote.Status = NormalizeStatus(dto.Status);
        quote.VatPercent = Math.Clamp(dto.VatPercent, 0, 20);
        quote.DiscountAmount = Math.Max(0, dto.DiscountAmount);
        quote.ShippingFee = Math.Max(0, dto.ShippingFee);
        quote.ValidUntil = dto.ValidUntil == default ? DateTime.UtcNow.AddDays(7) : dto.ValidUntil;

        if (string.IsNullOrWhiteSpace(quote.CustomerName))
            throw new InvalidOperationException("Customer name is required.");
        if (dto.Items.Count == 0)
            throw new InvalidOperationException("Quotation must have at least one item.");

        foreach (var itemDto in dto.Items)
        {
            Product? product = null;
            ProductVariant? variant = null;
            if (itemDto.ProductId.HasValue)
            {
                product = await _context.Products.Include(x => x.ProductVariants).FirstOrDefaultAsync(x => x.Id == itemDto.ProductId.Value);
                variant = itemDto.ProductVariantId.HasValue
                    ? product?.ProductVariants.FirstOrDefault(x => x.Id == itemDto.ProductVariantId.Value)
                    : product?.ProductVariants.OrderByDescending(x => x.IsDefault).FirstOrDefault();
            }

            var quantity = Math.Max(1, itemDto.Quantity);
            var unitPrice = itemDto.UnitPrice > 0 ? itemDto.UnitPrice : variant?.Price ?? product?.Price ?? 0;
            var discountPercent = Math.Clamp(itemDto.DiscountPercent, 0, 100);
            var discountAmount = Math.Max(0, itemDto.DiscountAmount + unitPrice * quantity * discountPercent / 100);
            var lineTotal = Math.Max(0, unitPrice * quantity - discountAmount);

            quote.Items.Add(new QuotationItem
            {
                ProductId = product?.Id,
                ProductVariantId = variant?.Id,
                ProductName = FirstNonEmpty(itemDto.ProductName, variant?.Name, product?.Name),
                ProductCode = FirstNonEmpty(itemDto.ProductCode, variant?.Sku, product?.ProductCode),
                Thumbnail = FirstNonEmpty(itemDto.Thumbnail, variant?.Image, product?.Thumbnail),
                Quantity = quantity,
                UnitPrice = unitPrice,
                DiscountPercent = discountPercent,
                DiscountAmount = discountAmount,
                LineTotal = lineTotal,
                Note = itemDto.Note.Trim()
            });
        }

        quote.SubTotal = quote.Items.Sum(x => x.UnitPrice * x.Quantity);
        var itemDiscount = quote.Items.Sum(x => x.DiscountAmount);
        quote.DiscountAmount += itemDiscount;
        var taxable = Math.Max(0, quote.SubTotal - quote.DiscountAmount);
        quote.VatAmount = Math.Round(taxable * quote.VatPercent / 100, 0, MidpointRounding.AwayFromZero);
        quote.TotalAmount = taxable + quote.VatAmount + quote.ShippingFee;
    }

    private async Task<string> NextQuoteCodeAsync()
    {
        var prefix = $"BG{DateTime.UtcNow:yyMMdd}";
        var count = await _context.Quotations.IgnoreQueryFilters().CountAsync(x => x.QuoteCode.StartsWith(prefix));
        return $"{prefix}-{count + 1:000}";
    }

    private static string CreatePublicToken()
    {
        Span<byte> bytes = stackalloc byte[24];
        RandomNumberGenerator.Fill(bytes);
        return Convert.ToBase64String(bytes).Replace("+", "-").Replace("/", "_").TrimEnd('=');
    }

    private static void ApplyExpiredStatus(Quotation quote)
    {
        if (quote.ValidUntil < DateTime.UtcNow && quote.Status is not ("approved" or "expired"))
            quote.Status = "expired";
    }

    private static string NormalizeStatus(string value)
    {
        var status = (value ?? "draft").Trim().ToLowerInvariant();
        return status is "draft" or "sent" or "viewed" or "approved" or "expired" ? status : "draft";
    }

    private static string NormalizeTemplate(string value)
    {
        var template = (value ?? "retail").Trim().ToLowerInvariant();
        return template is "retail" or "dealer" or "project" ? template : "retail";
    }

    private static string FirstNonEmpty(params string?[] values)
    {
        return values.FirstOrDefault(x => !string.IsNullOrWhiteSpace(x))?.Trim() ?? string.Empty;
    }

    private static QuotationDto ToDto(Quotation quote)
    {
        return new QuotationDto
        {
            Id = quote.Id,
            QuoteCode = quote.QuoteCode,
            PublicToken = quote.PublicToken,
            PublicUrl = $"/bao-gia/{quote.PublicToken}",
            Status = quote.Status,
            TemplateType = quote.TemplateType,
            CustomerName = quote.CustomerName,
            CustomerPhone = quote.CustomerPhone,
            CustomerEmail = quote.CustomerEmail,
            CompanyName = quote.CompanyName,
            TaxCode = quote.TaxCode,
            BillingAddress = quote.BillingAddress,
            ShippingAddress = quote.ShippingAddress,
            Note = quote.Note,
            SubTotal = quote.SubTotal,
            DiscountAmount = quote.DiscountAmount,
            VatPercent = quote.VatPercent,
            VatAmount = quote.VatAmount,
            ShippingFee = quote.ShippingFee,
            TotalAmount = quote.TotalAmount,
            ValidUntil = quote.ValidUntil,
            SentAt = quote.SentAt,
            ViewedAt = quote.ViewedAt,
            ViewCount = quote.ViewCount,
            ApprovedAt = quote.ApprovedAt,
            ConvertedOrderId = quote.ConvertedOrderId,
            CreatedAt = quote.CreatedAt,
            Items = quote.Items.Select(x => new QuotationItemDto
            {
                Id = x.Id,
                ProductId = x.ProductId,
                ProductVariantId = x.ProductVariantId,
                ProductName = x.ProductName,
                ProductCode = x.ProductCode,
                Thumbnail = x.Thumbnail,
                Quantity = x.Quantity,
                UnitPrice = x.UnitPrice,
                DiscountPercent = x.DiscountPercent,
                DiscountAmount = x.DiscountAmount,
                LineTotal = x.LineTotal,
                Note = x.Note
            }).ToList()
        };
    }

    private static string BuildPrintableHtmlSafe(Quotation quote)
    {
        string money(decimal value) => value.ToString("#,##0").Replace(",", ".") + "đ";
        string enc(string? value) => System.Net.WebUtility.HtmlEncode(value ?? string.Empty);
        var rows = string.Join("", quote.Items.Select((item, index) =>
            "<tr>" +
            $"<td>{index + 1}</td>" +
            $"<td><b>{enc(item.ProductName)}</b><br/><span>{enc(item.ProductCode)}</span></td>" +
            $"<td>{item.Quantity}</td>" +
            $"<td>{money(item.UnitPrice)}</td>" +
            $"<td>{money(item.DiscountAmount)}</td>" +
            $"<td>{money(item.LineTotal)}</td>" +
            "</tr>"));

        return string.Concat(
            "<!doctype html><html><head><meta charset=\"utf-8\"/><title>", enc(quote.QuoteCode), "</title>",
            "<style>body{font-family:Arial,sans-serif;margin:0;background:#f1f5f9;color:#0f172a}.page{max-width:920px;margin:24px auto;background:#fff;padding:32px;border:1px solid #dbe3ef;border-top:5px solid #4169e1}table{width:100%;border-collapse:collapse}td,th{border:1px solid #dbe3ef;padding:10px;text-align:left}th{background:#eef4ff}.brand{display:flex;justify-content:space-between;gap:24px}.logo{font-size:30px;font-weight:800;color:#4169e1}.logo span{color:#ff9418}.muted{color:#64748b}.total{font-size:24px;color:#d70018;font-weight:800}.pill{display:inline-block;border-radius:999px;background:#eef4ff;color:#4169e1;padding:6px 10px;font-weight:700;font-size:12px}@media print{body{background:#fff}.page{margin:0;border:0;border-top:5px solid #4169e1}}</style></head>",
            "<body><main class=\"page\"><section class=\"brand\"><div><div class=\"logo\">HUY<span>PHAT</span></div><p class=\"muted\">Huy Phát Electronics<br/>Hotline/Zalo: 0866 616 878</p></div><div><span class=\"pill\">", enc(quote.TemplateType.ToUpperInvariant()), "</span><h1>BÁO GIÁ</h1><p><b>Mã:</b> ", enc(quote.QuoteCode), "<br/><b>Hiệu lực:</b> ", quote.ValidUntil.ToString("dd/MM/yyyy"), "</p></div></section>",
            "<hr/><p><b>Khách hàng:</b> ", enc(quote.CustomerName), "<br/><b>Công ty:</b> ", enc(quote.CompanyName), "<br/><b>Điện thoại:</b> ", enc(quote.CustomerPhone), "<br/><b>Email:</b> ", enc(quote.CustomerEmail), "<br/><b>Địa chỉ giao hàng:</b> ", enc(quote.ShippingAddress), "</p>",
            "<table><thead><tr><th>#</th><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th>CK</th><th>Thành tiền</th></tr></thead><tbody>", rows, "</tbody></table>",
            "<table style=\"margin-top:16px\"><tr><td>Tạm tính</td><td>", money(quote.SubTotal), "</td></tr><tr><td>Chiết khấu</td><td>-", money(quote.DiscountAmount), "</td></tr><tr><td>VAT ", quote.VatPercent.ToString("0.#"), "%</td><td>", money(quote.VatAmount), "</td></tr><tr><td>Phí vận chuyển</td><td>", money(quote.ShippingFee), "</td></tr><tr><td><b>Tổng cộng</b></td><td class=\"total\">", money(quote.TotalAmount), "</td></tr></table>",
            "<p><b>Ghi chú:</b> ", enc(quote.Note), "</p><p class=\"muted\">Giá và tồn kho có thể được Huy Phát xác nhận lại tại thời điểm đặt hàng. Báo giá này có thể in hoặc lưu thành PDF từ trình duyệt.</p></main></body></html>");
    }

    private static string BuildPrintableHtml(Quotation quote)
    {
        string money(decimal value) => value.ToString("#,##0").Replace(",", ".") + "đ";
        var rows = string.Join("", quote.Items.Select((item, index) => $"""
          <tr>
            <td>{index + 1}</td>
            <td><b>{System.Net.WebUtility.HtmlEncode(item.ProductName)}</b><br/><span>{System.Net.WebUtility.HtmlEncode(item.ProductCode)}</span></td>
            <td>{item.Quantity}</td>
            <td>{money(item.UnitPrice)}</td>
            <td>{money(item.DiscountAmount)}</td>
            <td>{money(item.LineTotal)}</td>
          </tr>
        """));

        return """
        <!doctype html><html><head><meta charset="utf-8"/><title>{{quote.QuoteCode}}</title>
        <style>body{font-family:Arial,sans-serif;margin:0;background:#f1f5f9;color:#0f172a}.page{max-width:920px;margin:24px auto;background:#fff;padding:32px;border:1px solid #dbe3ef;border-top:5px solid #4169e1}table{width:100%;border-collapse:collapse}td,th{border:1px solid #dbe3ef;padding:10px;text-align:left}th{background:#eef4ff}.brand{display:flex;justify-content:space-between;gap:24px}.logo{font-size:30px;font-weight:800;color:#4169e1}.logo span{color:#ff9418}.muted{color:#64748b}.total{font-size:24px;color:#d70018;font-weight:800}.pill{display:inline-block;border-radius:999px;background:#eef4ff;color:#4169e1;padding:6px 10px;font-weight:700;font-size:12px}@media print{body{background:#fff}.page{margin:0;border:0;border-top:5px solid #4169e1}}</style></head>
        <body><main class="page"><section class="brand"><div><div class="logo">HUY<span>PHAT</span></div><p class="muted">Huy Phát Electronics<br/>Hotline/Zalo: 0866 616 878</p></div><div><span class="pill">{{quote.TemplateType.ToUpperInvariant()}}</span><h1>BÁO GIÁ</h1><p><b>Mã:</b> {{quote.QuoteCode}}<br/><b>Hiệu lực:</b> {{quote.ValidUntil:dd/MM/yyyy}}</p></div></section>
        <hr/><p><b>Khách hàng:</b> {{System.Net.WebUtility.HtmlEncode(quote.CustomerName)}}<br/><b>Công ty:</b> {{System.Net.WebUtility.HtmlEncode(quote.CompanyName)}}<br/><b>Điện thoại:</b> {{System.Net.WebUtility.HtmlEncode(quote.CustomerPhone)}}<br/><b>Email:</b> {{System.Net.WebUtility.HtmlEncode(quote.CustomerEmail)}}<br/><b>Địa chỉ giao hàng:</b> {{System.Net.WebUtility.HtmlEncode(quote.ShippingAddress)}}</p>
        <table><thead><tr><th>#</th><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th>CK</th><th>Thành tiền</th></tr></thead><tbody>{{rows}}</tbody></table>
        <table style="margin-top:16px"><tr><td>Tạm tính</td><td>{{money(quote.SubTotal)}}</td></tr><tr><td>Chiết khấu</td><td>-{{money(quote.DiscountAmount)}}</td></tr><tr><td>VAT {{quote.VatPercent:0.#}}%</td><td>{{money(quote.VatAmount)}}</td></tr><tr><td>Phí vận chuyển</td><td>{{money(quote.ShippingFee)}}</td></tr><tr><td><b>Tổng cộng</b></td><td class="total">{{money(quote.TotalAmount)}}</td></tr></table>
        <p><b>Ghi chú:</b> {{System.Net.WebUtility.HtmlEncode(quote.Note)}}</p><p class="muted">Giá và tồn kho có thể được Huy Phát xác nhận lại tại thời điểm đặt hàng. Báo giá này có thể in hoặc lưu thành PDF từ trình duyệt.</p></main></body></html>
        """;
    }

    private static string BuildPrintableHtmlLegacy(Quotation quote)
    {
        string money(decimal value) => value.ToString("#,##0").Replace(",", ".") + "đ";
        var rows = string.Join("", quote.Items.Select((item, index) => $"""
          <tr><td>{index + 1}</td><td><b>{System.Net.WebUtility.HtmlEncode(item.ProductName)}</b><br/><span>{System.Net.WebUtility.HtmlEncode(item.ProductCode)}</span></td><td>{item.Quantity}</td><td>{money(item.UnitPrice)}</td><td>{money(item.DiscountAmount)}</td><td>{money(item.LineTotal)}</td></tr>
        """));
        return """
        <!doctype html><html><head><meta charset="utf-8"/><title>{{quote.QuoteCode}}</title>
        <style>body{font-family:Arial,sans-serif;margin:0;background:#f1f5f9;color:#0f172a}.page{max-width:920px;margin:24px auto;background:#fff;padding:32px;border:1px solid #dbe3ef}table{width:100%;border-collapse:collapse}td,th{border:1px solid #dbe3ef;padding:10px;text-align:left}th{background:#eef4ff}.brand{display:flex;justify-content:space-between;gap:24px}.logo{font-size:30px;font-weight:800;color:#4169e1}.logo span{color:#ff9418}.total{font-size:24px;color:#d70018;font-weight:800}@media print{body{background:#fff}.page{margin:0;border:0}}</style></head>
        <body><main class="page"><section class="brand"><div><div class="logo">HUY<span>PHAT</span></div><p>Huy Phat Electronics<br/>Hotline/Zalo: 0866 616 878</p></div><div><h1>BÁO GIÁ</h1><p><b>Mã:</b> {{quote.QuoteCode}}<br/><b>Hiệu lực:</b> {{quote.ValidUntil:dd/MM/yyyy}}</p></div></section>
        <hr/><p><b>Khách hàng:</b> {{System.Net.WebUtility.HtmlEncode(quote.CustomerName)}}<br/><b>Công ty:</b> {{System.Net.WebUtility.HtmlEncode(quote.CompanyName)}}<br/><b>Điện thoại:</b> {{System.Net.WebUtility.HtmlEncode(quote.CustomerPhone)}}<br/><b>Email:</b> {{System.Net.WebUtility.HtmlEncode(quote.CustomerEmail)}}</p>
        <table><thead><tr><th>#</th><th>Sản phẩm</th><th>SL</th><th>Đơn giá</th><th>CK</th><th>Thành tiền</th></tr></thead><tbody>{{rows}}</tbody></table>
        <table style="margin-top:16px"><tr><td>Tạm tính</td><td>{{money(quote.SubTotal)}}</td></tr><tr><td>Chiết khấu</td><td>-{{money(quote.DiscountAmount)}}</td></tr><tr><td>VAT {{quote.VatPercent:0.#}}%</td><td>{{money(quote.VatAmount)}}</td></tr><tr><td>Phí vận chuyển</td><td>{{money(quote.ShippingFee)}}</td></tr><tr><td><b>Tổng cộng</b></td><td class="total">{{money(quote.TotalAmount)}}</td></tr></table>
        <p><b>Ghi chú:</b> {{System.Net.WebUtility.HtmlEncode(quote.Note)}}</p><p>Giá và tồn kho có thể được Huy Phát xác nhận lại tại thời điểm đặt hàng.</p></main></body></html>
        """;
    }
}

public class QuotationUpsertDto
{
    public string Status { get; set; } = "draft";
    public string TemplateType { get; set; } = "retail";
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerPhone { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string TaxCode { get; set; } = string.Empty;
    public string BillingAddress { get; set; } = string.Empty;
    public string ShippingAddress { get; set; } = string.Empty;
    public string Note { get; set; } = string.Empty;
    public decimal DiscountAmount { get; set; }
    public decimal VatPercent { get; set; } = 10;
    public decimal ShippingFee { get; set; }
    public DateTime ValidUntil { get; set; } = DateTime.UtcNow.AddDays(7);
    public List<QuotationItemUpsertDto> Items { get; set; } = new();
}

public class QuotationItemUpsertDto
{
    public Guid? ProductId { get; set; }
    public Guid? ProductVariantId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductCode { get; set; } = string.Empty;
    public string Thumbnail { get; set; } = string.Empty;
    public int Quantity { get; set; } = 1;
    public decimal UnitPrice { get; set; }
    public decimal DiscountPercent { get; set; }
    public decimal DiscountAmount { get; set; }
    public string Note { get; set; } = string.Empty;
}

public class QuotationDto : QuotationUpsertDto
{
    public Guid Id { get; set; }
    public string QuoteCode { get; set; } = string.Empty;
    public string PublicToken { get; set; } = string.Empty;
    public string PublicUrl { get; set; } = string.Empty;
    public decimal SubTotal { get; set; }
    public decimal VatAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public DateTime? SentAt { get; set; }
    public DateTime? ViewedAt { get; set; }
    public int ViewCount { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public Guid? ConvertedOrderId { get; set; }
    public DateTime CreatedAt { get; set; }
    public new List<QuotationItemDto> Items { get; set; } = new();
}

public class QuotationItemDto : QuotationItemUpsertDto
{
    public Guid Id { get; set; }
    public decimal LineTotal { get; set; }
}
