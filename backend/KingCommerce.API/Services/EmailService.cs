using System.Globalization;
using System.Net;
using System.Net.Mail;
using System.Net.Mime;
using System.Text;
using KingCommerce.API.Entities;
using Microsoft.Extensions.Logging;

namespace KingCommerce.API.Services;

public record EmailSendResult(bool Success, string Status, string Message);

public record EmailContent(string Html, List<EmailInlineAsset> InlineAssets);

public record EmailInlineAsset(string ContentId, string FilePath, string ContentType);

public record ManualEmailRequest(
    string Subject,
    string PreviewText,
    string HtmlBody,
    string PlainTextBody,
    Dictionary<string, string>? MergeTags,
    bool IncludeUnsubscribeLink);

public record SmtpDiagnostics(
    string Host,
    int Port,
    string Username,
    string FromAddress,
    string FromName,
    string AdminTo,
    bool EnableSsl,
    bool HasPassword,
    string LogoUrl);

public class EmailService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailService> _logger;
    private readonly IWebHostEnvironment _environment;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger, IWebHostEnvironment environment)
    {
        _configuration = configuration;
        _logger = logger;
        _environment = environment;
    }

    public async Task SendCheckoutOrderCreatedAsync(Order order)
    {
        var tasks = new List<Task<EmailSendResult>>();

        if (!string.IsNullOrWhiteSpace(order.CustomerEmail))
        {
            tasks.Add(SendAsync(
                order.CustomerEmail,
                $"Huy Phát đã nhận đơn hàng {order.OrderCode}",
                BuildOrderEmail(
                    order,
                    "Đặt hàng thành công",
                    "Cảm ơn bạn đã đặt hàng tại Huy Phát Electronics. Đội ngũ Huy Phát đã nhận thông tin và sẽ liên hệ xác nhận tồn kho, thanh toán và phương án giao hàng trong thời gian sớm nhất.",
                    false)));
        }

        foreach (var adminEmail in GetAdminRecipients())
        {
            tasks.Add(SendAsync(
                adminEmail,
                $"Đơn hàng mới {order.OrderCode} - {FormatCurrency(order.TotalAmount)}",
                BuildAdminNewOrderEmail(order)));
        }

        await Task.WhenAll(tasks);
    }

    public async Task SendOrderConfirmationAsync(Order order)
    {
        await SendAsync(
            order.CustomerEmail,
            $"Xác nhận đơn hàng {order.OrderCode}",
            BuildOrderEmail(
                order,
                "Đơn hàng đã được xác nhận",
                "Huy Phát đã xác nhận đơn hàng và sẽ tiếp tục xử lý giao hàng theo thông tin bên dưới.",
                false));
    }

    public async Task SendPaymentReceiptAsync(Order order, PaymentTransaction payment)
    {
        await SendAsync(
            order.CustomerEmail,
            $"Biên lai thanh toán {order.OrderCode}",
            BuildPaymentEmail(order, payment));
    }

    public async Task SendShipmentNotificationAsync(Order order, OrderTracking tracking)
    {
        await SendAsync(
            order.CustomerEmail,
            $"Đơn hàng {order.OrderCode} đang được giao",
            BuildShipmentEmail(order, tracking));
    }

    public async Task SendDeliveryNotificationAsync(Order order)
    {
        await SendAsync(
            order.CustomerEmail,
            $"Đơn hàng {order.OrderCode} đã giao thành công",
            BuildOrderEmail(
                order,
                "Giao hàng thành công",
                "Đơn hàng đã được giao. Cảm ơn bạn đã tin chọn Huy Phát Electronics.",
                false));
    }

    public async Task SendReviewRequestAsync(Order order)
    {
        await SendAsync(
            order.CustomerEmail,
            $"Đánh giá đơn hàng {order.OrderCode}",
            BuildOrderEmail(
                order,
                "Bạn đánh giá trải nghiệm mua hàng nhé?",
                "Huy Phát rất mong nhận được phản hồi của bạn để phục vụ tốt hơn trong các lần mua tiếp theo.",
                false));

    }

    public Task<EmailSendResult> SendMarketingCampaignAsync(
        string to,
        MarketingCampaign campaign,
        IReadOnlyCollection<Product> products,
        string subject,
        string previewText)
    {
        return SendAsync(
            to,
            subject,
            BuildMarketingEmail(campaign, products, previewText));
    }

    public Task<EmailSendResult> SendTestEmailAsync(string to)
    {
        return SendAsync(
            to,
            "Kiểm tra SMTP Huy Phát Electronics",
            BuildShell("Kiểm tra SMTP thành công", """
                <tr>
                  <td>
                    <p style="margin:0;color:#64748b;font-size:15px;line-height:24px;">Nếu bạn nhận được email này, cấu hình SMTP của Huy Phát Electronics đang hoạt động.</p>
                  </td>
                </tr>
                """));
    }

    public Task<EmailSendResult> SendManualEmailAsync(string to, ManualEmailRequest request)
    {
        var tags = BuildDefaultMergeTags(to, request.MergeTags);
        var content = BuildManualEmail(request, tags);
        var subject = ApplyMergeTags(request.Subject, tags);
        return SendAsync(to, subject, content);
    }

    public string PreviewManualEmail(ManualEmailRequest request)
    {
        var tags = BuildDefaultMergeTags("khach@example.com", request.MergeTags);
        return BuildManualEmail(request, tags).Html;
    }

    public SmtpDiagnostics GetDiagnostics()
    {
        var host = GetSetting("Smtp:Host", "MAIL_HOST") ?? string.Empty;
        var username = GetSetting("Smtp:Username", "MAIL_USERNAME") ?? string.Empty;
        var password = NormalizeSmtpPassword(host, GetSetting("Smtp:Password", "MAIL_PASSWORD"));
        var fromAddress = GetSetting("Smtp:From", "Smtp:FromAddress", "MAIL_FROM_ADDRESS") ?? username;
        var fromName = GetSetting("Smtp:FromName", "MAIL_FROM_NAME") ?? "Huy Phát Electronics";
        var adminTo = string.Join(", ", GetAdminRecipients());

        return new SmtpDiagnostics(
            host,
            GetIntSetting(587, "Smtp:Port", "MAIL_PORT"),
            MaskEmail(username),
            MaskEmail(fromAddress),
            fromName,
            MaskRecipients(adminTo),
            ShouldEnableSsl(),
            !string.IsNullOrWhiteSpace(password),
            GetLogoUrl());
    }

    private async Task<EmailSendResult> SendAsync(string to, string subject, EmailContent content)
    {
        if (string.IsNullOrWhiteSpace(to))
            return new EmailSendResult(false, "skipped", "Recipient email is empty.");

        var host = GetSetting("Smtp:Host", "MAIL_HOST");
        var username = GetSetting("Smtp:Username", "MAIL_USERNAME");
        var password = NormalizeSmtpPassword(host, GetSetting("Smtp:Password", "MAIL_PASSWORD"));
        var fromAddress = GetSetting("Smtp:From", "Smtp:FromAddress", "MAIL_FROM_ADDRESS") ?? username;
        var fromName = GetSetting("Smtp:FromName", "MAIL_FROM_NAME") ?? "Huy Phát Electronics";

        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(fromAddress))
        {
            _logger.LogInformation("Email skipped because SMTP is not configured. To={To}, Subject={Subject}", to, subject);
            return new EmailSendResult(false, "skipped", "SMTP host or from address is missing.");
        }

        if (!string.IsNullOrWhiteSpace(username) && string.IsNullOrWhiteSpace(password))
        {
            _logger.LogWarning("Email skipped because SMTP username is configured but password is missing. To={To}, Subject={Subject}", to, subject);
            return new EmailSendResult(false, "skipped", "SMTP password is missing.");
        }

        try
        {
            using var client = new SmtpClient(host)
            {
                Port = GetIntSetting(587, "Smtp:Port", "MAIL_PORT"),
                EnableSsl = ShouldEnableSsl(),
                DeliveryMethod = SmtpDeliveryMethod.Network,
                UseDefaultCredentials = false
            };

            if (!string.IsNullOrWhiteSpace(username) && !string.IsNullOrWhiteSpace(password))
                client.Credentials = new NetworkCredential(username, password);

            using var message = new MailMessage
            {
                From = new MailAddress(fromAddress, fromName, Encoding.UTF8),
                Subject = subject,
                SubjectEncoding = Encoding.UTF8,
                Body = content.Html,
                BodyEncoding = Encoding.UTF8,
                IsBodyHtml = true
            };
            message.To.Add(new MailAddress(to));

            if (content.InlineAssets.Count > 0)
            {
                var htmlView = AlternateView.CreateAlternateViewFromString(content.Html, Encoding.UTF8, MediaTypeNames.Text.Html);
                foreach (var asset in content.InlineAssets)
                {
                    if (!File.Exists(asset.FilePath))
                        continue;

                    var resource = new LinkedResource(asset.FilePath, asset.ContentType)
                    {
                        ContentId = asset.ContentId,
                        TransferEncoding = TransferEncoding.Base64
                    };
                    resource.ContentType.Name = Path.GetFileName(asset.FilePath);
                    htmlView.LinkedResources.Add(resource);
                }

                message.AlternateViews.Add(htmlView);
            }

            await client.SendMailAsync(message);
            _logger.LogInformation("Email sent. To={To}, Subject={Subject}", to, subject);
            return new EmailSendResult(true, "sent", "Email sent successfully.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Email send failed. To={To}, Subject={Subject}", to, subject);
            return new EmailSendResult(false, "failed", ex.Message);
        }
    }

    private IEnumerable<string> GetAdminRecipients()
    {
        var raw = GetSetting("Smtp:AdminTo", "Mail:AdminTo", "MAIL_ADMIN_ADDRESS", "MAIL_ADMIN_TO")
            ?? GetSetting("Smtp:From", "Smtp:FromAddress", "MAIL_FROM_ADDRESS");

        return (raw ?? string.Empty)
            .Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase);
    }

    private bool ShouldEnableSsl()
    {
        var explicitSsl = GetSetting("Smtp:EnableSsl");
        if (bool.TryParse(explicitSsl, out var ssl))
            return ssl;

        var encryption = GetSetting("Smtp:Encryption", "MAIL_ENCRYPTION");
        return string.IsNullOrWhiteSpace(encryption) ||
               encryption.Equals("tls", StringComparison.OrdinalIgnoreCase) ||
               encryption.Equals("ssl", StringComparison.OrdinalIgnoreCase) ||
               encryption.Equals("starttls", StringComparison.OrdinalIgnoreCase);
    }

    private string? GetSetting(params string[] keys)
    {
        foreach (var key in keys)
        {
            var value = _configuration[key];
            if (!string.IsNullOrWhiteSpace(value))
                return value.Trim();
        }

        return null;
    }

    private int GetIntSetting(int fallback, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (int.TryParse(_configuration[key], NumberStyles.Integer, CultureInfo.InvariantCulture, out var value))
                return value;
        }

        return fallback;
    }

    private string GetLogoUrl()
    {
        var configured = GetSetting("Email:LogoUrl", "Smtp:LogoUrl", "MAIL_LOGO_URL");
        if (!string.IsNullOrWhiteSpace(configured))
            return configured;

        var frontendBaseUrl = GetSetting("Frontend:BaseUrl")?.TrimEnd('/');
        return string.IsNullOrWhiteSpace(frontendBaseUrl)
            ? "https://huyphatelectronics.com/images/hp-electronics-logo.png"
            : $"{frontendBaseUrl}/images/hp-electronics-logo.png";
    }

    private string GetOrderUrl(Order order)
    {
        var frontendBaseUrl = GetSetting("Frontend:BaseUrl")?.TrimEnd('/');
        return string.IsNullOrWhiteSpace(frontendBaseUrl)
            ? $"https://huyphatelectronics.com/admin/orders/{order.Id}"
            : $"{frontendBaseUrl}/admin/orders/{order.Id}";
    }

    private string GetProductUrl(Product product)
    {
        var frontendBaseUrl = GetSetting("Frontend:BaseUrl")?.TrimEnd('/');
        return string.IsNullOrWhiteSpace(frontendBaseUrl)
            ? $"https://huyphatelectronics.com/products/{product.Slug}"
            : $"{frontendBaseUrl}/products/{product.Slug}";
    }

    private string GetMarketingUrl(MarketingCampaign campaign)
    {
        var url = campaign.LandingPageUrl?.Trim();
        if (string.IsNullOrWhiteSpace(url))
            return string.Empty;

        if (Uri.TryCreate(url, UriKind.Absolute, out _))
            return url;

        var frontendBaseUrl = GetSetting("Frontend:BaseUrl")?.TrimEnd('/');
        return string.IsNullOrWhiteSpace(frontendBaseUrl)
            ? $"https://huyphatelectronics.com/{url.TrimStart('/')}"
            : $"{frontendBaseUrl}/{url.TrimStart('/')}";
    }

    private static string TrimWrappedQuotes(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        return value.Trim().Trim('"', '\'');
    }

    private static string NormalizeSmtpPassword(string? host, string? value)
    {
        var password = TrimWrappedQuotes(value);
        if (string.IsNullOrWhiteSpace(password))
            return string.Empty;

        return host?.Contains("gmail.com", StringComparison.OrdinalIgnoreCase) == true
            ? string.Concat(password.Where(character => !char.IsWhiteSpace(character)))
            : password;
    }

    private static string MaskRecipients(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        return string.Join(", ", value
            .Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(MaskEmail));
    }

    private static string MaskEmail(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var parts = value.Split('@', 2);
        if (parts.Length != 2)
            return "***";

        var name = parts[0];
        var visibleName = name.Length == 0 ? "***" : name.Length <= 2 ? $"{name[0]}***" : $"{name[..2]}***";
        return $"{visibleName}@{parts[1]}";
    }

    private string? ResolveLogoSource(List<EmailInlineAsset> assets)
    {
        var logoPath = ResolveLocalPublicFile("/images/hp-electronics-logo.png")
            ?? ResolveLocalPublicFile("/images/hp-electronics-logo-transparent.png");

        return logoPath is null ? null : AddInlineAsset(assets, logoPath, "logo");
    }

    private string? ResolveImageSource(string? value, List<EmailInlineAsset> assets, string contentIdPrefix)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        var cleanValue = value.Trim();
        if (Uri.TryCreate(cleanValue, UriKind.Absolute, out var uri) &&
            (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps))
            return cleanValue;

        var localFile = ResolveLocalPublicFile(cleanValue);
        if (localFile is not null)
            return AddInlineAsset(assets, localFile, contentIdPrefix);

        var frontendBaseUrl = GetSetting("Frontend:BaseUrl")?.TrimEnd('/');
        if (!string.IsNullOrWhiteSpace(frontendBaseUrl))
            return $"{frontendBaseUrl}/{cleanValue.TrimStart('/')}";

        return null;
    }

    private string? ResolveLocalPublicFile(string value)
    {
        var relativePath = value.Split('?', '#')[0].Trim().TrimStart('/', '\\');
        if (string.IsNullOrWhiteSpace(relativePath))
            return null;

        var root = Directory.GetParent(_environment.ContentRootPath)?.Parent?.FullName;
        var candidates = new[]
        {
            root is null ? null : Path.Combine(root, "frontend", "public", relativePath),
            Path.Combine(_environment.ContentRootPath, "wwwroot", relativePath),
            Path.Combine(_environment.ContentRootPath, "frontend", "public", relativePath)
        };

        return candidates.FirstOrDefault(path => !string.IsNullOrWhiteSpace(path) && File.Exists(path));
    }

    private static string AddInlineAsset(List<EmailInlineAsset> assets, string filePath, string contentIdPrefix)
    {
        var existing = assets.FirstOrDefault(asset => asset.FilePath.Equals(filePath, StringComparison.OrdinalIgnoreCase));
        if (existing is not null)
            return $"cid:{existing.ContentId}";

        var contentId = $"{contentIdPrefix}-{Guid.NewGuid():N}@huyphatelectronics";
        assets.Add(new EmailInlineAsset(contentId, filePath, GetContentType(filePath)));
        return $"cid:{contentId}";
    }

    private static string GetContentType(string filePath)
    {
        return Path.GetExtension(filePath).ToLowerInvariant() switch
        {
            ".jpg" or ".jpeg" => MediaTypeNames.Image.Jpeg,
            ".png" => "image/png",
            ".gif" => MediaTypeNames.Image.Gif,
            ".webp" => "image/webp",
            _ => MediaTypeNames.Application.Octet
        };
    }

    private EmailContent BuildOrderEmail(Order order, string title, string intro, bool isAdmin)
    {
        var assets = new List<EmailInlineAsset>();
        var actionUrl = isAdmin ? GetOrderUrl(order) : string.Empty;
        var actionHtml = isAdmin
            ? $"""
                <tr>
                  <td style="padding:22px 0 4px;">
                    <a href="{Html(actionUrl)}" style="display:inline-block;background:#365fcf;color:#ffffff;text-decoration:none;font-weight:700;border-radius:12px;padding:12px 18px;font-size:14px;line-height:20px;">Mở đơn trong admin</a>
                  </td>
                </tr>
                """
            : string.Empty;

        return BuildShell(title, $"""
            <tr>
              <td>
                <p style="margin:0;color:#334155;font-size:15px;line-height:25px;">{Html(intro)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:18px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="summary-card" style="border-collapse:collapse;background:#f8fbff;border:1px solid #dbeafe;border-radius:16px;overflow:hidden;">
                  <tr>
                    <td class="summary-cell" style="padding:18px;">
                      <div style="color:#365fcf;font-size:12px;font-weight:700;text-transform:uppercase;">Mã đơn hàng</div>
                      <div style="margin-top:5px;color:#111827;font-size:21px;line-height:28px;font-weight:800;">{Html(order.OrderCode)}</div>
                    </td>
                    <td class="summary-cell summary-total" align="right" style="padding:18px;">
                      <div style="color:#365fcf;font-size:12px;font-weight:700;text-transform:uppercase;">Tổng thanh toán</div>
                      <div style="margin-top:5px;color:#c8102e;font-size:21px;line-height:28px;font-weight:800;">{FormatCurrency(order.TotalAmount)}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            {actionHtml}
            {BuildCustomerBlock(order)}
            {BuildItemsTable(order, assets)}
            {BuildTotalsTable(order)}
            {BuildInvoiceBlock(order)}
            """, assets);
    }

    private EmailContent BuildAdminNewOrderEmail(Order order)
    {
        var assets = new List<EmailInlineAsset>();
        var actionUrl = GetOrderUrl(order);

        return BuildShell("Đơn hàng mới cần xử lý", $"""
            <tr>
              <td>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#f8fbff;border:1px solid #dbeafe;border-radius:16px;overflow:hidden;">
                  <tr>
                    <td class="summary-cell" style="padding:18px;">
                      <div style="color:#365fcf;font-size:12px;font-weight:700;text-transform:uppercase;">Mã đơn hàng</div>
                      <div style="margin-top:5px;color:#111827;font-size:21px;line-height:28px;font-weight:800;">{Html(order.OrderCode)}</div>
                    </td>
                    <td class="summary-cell" style="padding:18px;">
                      <div style="color:#365fcf;font-size:12px;font-weight:700;text-transform:uppercase;">Khách hàng</div>
                      <div style="margin-top:5px;color:#111827;font-size:16px;line-height:24px;font-weight:700;">{Html(order.CustomerName)}</div>
                      <div style="margin-top:3px;color:#667085;font-size:13px;line-height:19px;">{Html(order.CustomerPhone)}</div>
                    </td>
                    <td class="summary-cell summary-total" align="right" style="padding:18px;">
                      <div style="color:#365fcf;font-size:12px;font-weight:700;text-transform:uppercase;">Tổng thanh toán</div>
                      <div style="margin-top:5px;color:#c8102e;font-size:21px;line-height:28px;font-weight:800;">{FormatCurrency(order.TotalAmount)}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding-top:18px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td class="summary-cell" style="width:33.33%;padding:12px 10px 12px 0;">
                      {BuildAdminMetric("Trạng thái đơn", FormatOrderStatus(order.Status.ToString()), "#eef3ff", "#365fcf")}
                    </td>
                    <td class="summary-cell" style="width:33.33%;padding:12px 5px;">
                      {BuildAdminMetric("Thanh toán", FormatPaymentMethod(order.PaymentMethod), "#fff5f5", "#c8102e")}
                    </td>
                    <td class="summary-cell" style="width:33.33%;padding:12px 0 12px 10px;">
                      {BuildAdminMetric("Vận chuyển", FormatShippingMethod(order.ShippingMethod), "#f8fbff", "#365fcf")}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding-top:8px;">
                <p style="margin:0;color:#334155;font-size:15px;line-height:25px;">Khách vừa hoàn tất đặt hàng trên website. Vui lòng kiểm tra tồn kho, xác nhận phương thức thanh toán và liên hệ khách hàng sớm.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 0 2px;">
                <a href="{Html(actionUrl)}" style="display:inline-block;background:#365fcf;color:#ffffff;text-decoration:none;font-weight:700;border-radius:12px;padding:13px 18px;font-size:14px;line-height:20px;">Mở đơn trong admin</a>
              </td>
            </tr>
            {BuildAdminCustomerBlock(order)}
            {BuildItemsTable(order, assets)}
            {BuildTotalsTable(order)}
            {BuildInvoiceBlock(order)}
            """, assets);
    }

    private EmailContent BuildMarketingEmail(MarketingCampaign campaign, IReadOnlyCollection<Product> products, string previewText)
    {
        var assets = new List<EmailInlineAsset>();
        var landingUrl = GetMarketingUrl(campaign);
        var ctaHtml = string.IsNullOrWhiteSpace(landingUrl)
            ? string.Empty
            : $"""
                <tr>
                  <td style="padding-top:22px;">
                    <a href="{Html(landingUrl)}" style="display:inline-block;background:#d70018;color:#ffffff;text-decoration:none;font-weight:800;border-radius:12px;padding:14px 20px;font-size:14px;line-height:20px;">Xem ưu đãi ngay</a>
                  </td>
                </tr>
                """;

        var voucherHtml = string.IsNullOrWhiteSpace(campaign.VoucherCode)
            ? string.Empty
            : $"""
                <tr>
                  <td style="padding-top:18px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#fff5f5;border:1px solid #fecdd3;border-radius:16px;overflow:hidden;">
                      <tr>
                        <td style="padding:16px 18px;">
                          <div style="color:#c8102e;font-size:12px;font-weight:800;text-transform:uppercase;">Mã khuyến mãi</div>
                          <div style="margin-top:6px;color:#111827;font-size:24px;line-height:30px;font-weight:900;letter-spacing:1px;">{Html(campaign.VoucherCode)}</div>
                          <div style="margin-top:6px;color:#667085;font-size:13px;line-height:20px;font-weight:600;">Nhập mã khi thanh toán để áp dụng ưu đãi nếu đơn hàng đủ điều kiện.</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                """;

        return BuildShell(campaign.Name, $"""
            <tr>
              <td>
                <p style="margin:0;color:#334155;font-size:15px;line-height:25px;">{Html(previewText)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:18px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#f8fbff;border:1px solid #dbeafe;border-radius:16px;overflow:hidden;">
                  <tr>
                    <td class="summary-cell" style="padding:18px;">
                      <div style="color:#365fcf;font-size:12px;font-weight:800;text-transform:uppercase;">Ưu đãi</div>
                      <div style="margin-top:5px;color:#c8102e;font-size:34px;line-height:40px;font-weight:900;">-{campaign.DiscountPercent:0}%</div>
                    </td>
                    <td class="summary-cell" style="padding:18px;">
                      <div style="color:#365fcf;font-size:12px;font-weight:800;text-transform:uppercase;">Thời gian áp dụng</div>
                      <div style="margin-top:5px;color:#111827;font-size:15px;line-height:23px;font-weight:700;">{Html(FormatDateRange(campaign.StartDate, campaign.EndDate))}</div>
                      <div style="margin-top:5px;color:#667085;font-size:13px;line-height:20px;font-weight:600;">{Html(DescribeCampaignCondition(campaign))}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            {voucherHtml}
            {BuildMarketingDetails(campaign)}
            {BuildMarketingProducts(products, assets)}
            {ctaHtml}
            """, assets);
    }

    private EmailContent BuildManualEmail(ManualEmailRequest request, Dictionary<string, string> tags)
    {
        var body = string.IsNullOrWhiteSpace(request.HtmlBody)
            ? TextToHtml(request.PlainTextBody)
            : request.HtmlBody;

        body = ApplyMergeTags(body, tags);

        var preview = string.IsNullOrWhiteSpace(request.PreviewText)
            ? string.Empty
            : $"""
                <tr>
                  <td style="padding-bottom:14px;">
                    <p style="margin:0;color:#64748b;font-size:14px;line-height:22px;font-weight:600;">{Html(ApplyMergeTags(request.PreviewText, tags))}</p>
                  </td>
                </tr>
                """;

        var unsubscribe = request.IncludeUnsubscribeLink
            ? $"""
                <tr>
                  <td style="padding-top:20px;">
                    <div style="border-top:1px solid #e2e8f0;padding-top:14px;color:#64748b;font-size:12px;line-height:20px;">
                      Bạn nhận email này vì đã đăng ký nhận báo giá/khuyến mãi từ Huy Phát Electronics.
                      <a href="{Html(tags.GetValueOrDefault("unsubscribe_url", "#"))}" style="color:#365fcf;font-weight:700;">Hủy đăng ký</a>
                    </div>
                  </td>
                </tr>
                """
            : string.Empty;

        return BuildShell(ApplyMergeTags(request.Subject, tags), $"""
            {preview}
            <tr>
              <td style="color:#334155;font-size:15px;line-height:25px;">
                {body}
              </td>
            </tr>
            {unsubscribe}
            """);
    }

    private string BuildMarketingProducts(IReadOnlyCollection<Product> products, List<EmailInlineAsset> assets)
    {
        if (products.Count == 0)
            return string.Empty;

        var rows = new StringBuilder();
        var index = 0;
        foreach (var product in products)
        {
            index++;
            var variant = product.ProductVariants.FirstOrDefault(x => x.IsDefault)
                ?? product.ProductVariants.OrderBy(x => x.CreatedAt).FirstOrDefault();
            var price = variant?.Price ?? product.Price;
            var originalPrice = variant?.OriginalPrice ?? product.OriginalPrice;
            var image = !string.IsNullOrWhiteSpace(variant?.Image) ? variant.Image : product.Thumbnail;
            var imageSrc = ResolveImageSource(image, assets, $"marketing-product-{index}");
            var oldPriceHtml = originalPrice.HasValue && originalPrice.Value > price
                ? $"""<span style="display:block;margin-top:3px;color:#94a3b8;font-size:12px;line-height:18px;font-weight:600;text-decoration:line-through;">{FormatCurrency(originalPrice.Value)}</span>"""
                : string.Empty;
            var productUrl = GetProductUrl(product);
            var imageHtml = string.IsNullOrWhiteSpace(imageSrc)
                ? $"""<div style="width:88px;height:88px;border-radius:15px;background:#ffffff;border:1px solid #d8e2f3;color:#365fcf;font-size:22px;font-weight:900;line-height:88px;text-align:center;">HP</div>"""
                : $"""
                  <span style="display:block;width:88px;height:88px;border-radius:15px;border:1px solid #e2e8f0;background:#ffffff;padding:7px;box-sizing:border-box;">
                    <img src="{Html(imageSrc)}" width="72" height="72" alt="{Html(product.Name)}" style="display:block;width:72px;height:72px;border:0;outline:none;text-decoration:none;object-fit:contain;background:#ffffff;">
                  </span>
                  """;

            rows.Append($"""
                <tr>
                  <td style="padding:14px;border-top:1px solid #e2e8f0;">
                    <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                      <tr>
                        <td style="width:102px;padding-right:14px;" valign="top">{imageHtml}</td>
                        <td valign="top">
                          <a href="{Html(productUrl)}" style="color:#111827;text-decoration:none;font-size:14px;line-height:21px;font-weight:800;">{Html(product.Name)}</a>
                          <div style="margin-top:5px;color:#64748b;font-size:12px;line-height:18px;font-weight:600;">Mã: {Html(variant?.Sku ?? product.ProductCode)}</div>
                          <div style="margin-top:8px;color:#c8102e;font-size:16px;line-height:22px;font-weight:900;">{FormatCurrency(price)}</div>
                          {oldPriceHtml}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                """);
        }

        return $"""
            <tr>
              <td style="padding-top:22px;">
                <h2 style="margin:0 0 12px;color:#111827;font-size:18px;line-height:24px;font-weight:700;">Sản phẩm nổi bật trong chương trình</h2>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #d8e2f3;border-radius:15px;overflow:hidden;">
                  {rows}
                </table>
              </td>
            </tr>
            """;
    }

    private static string BuildMarketingDetails(MarketingCampaign campaign)
    {
        return $"""
            <tr>
              <td style="padding-top:22px;">
                <h2 style="margin:0 0 12px;color:#111827;font-size:18px;line-height:24px;font-weight:700;">Thông tin chương trình</h2>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #d8e2f3;border-radius:15px;overflow:hidden;">
                  {BuildInfoRow("Tên chương trình", campaign.Name)}
                  {BuildInfoRow("Mô tả", campaign.Description)}
                  {BuildInfoRow("Phạm vi áp dụng", DescribeCampaignScope(campaign.Scope))}
                  {BuildInfoRow("Điều kiện", DescribeCampaignCondition(campaign))}
                  {BuildInfoRow("Thời gian", FormatDateRange(campaign.StartDate, campaign.EndDate))}
                </table>
              </td>
            </tr>
            """;
    }

    private EmailContent BuildPaymentEmail(Order order, PaymentTransaction payment)
    {
        return BuildShell("Thanh toán thành công", $"""
            <tr>
              <td>
                <p style="margin:0;color:#64748b;font-size:15px;line-height:24px;">Huy Phát đã ghi nhận thanh toán cho đơn hàng của bạn.</p>
              </td>
            </tr>
            {BuildKeyValueRows(new[]
            {
                ("Mã đơn hàng", order.OrderCode),
                ("Mã giao dịch", payment.TransactionCode),
                ("Số tiền", FormatCurrency(payment.Amount)),
                ("Trạng thái", payment.Status)
            })}
            """);
    }

    private EmailContent BuildShipmentEmail(Order order, OrderTracking tracking)
    {
        return BuildShell("Đơn hàng đang được giao", $"""
            <tr>
              <td>
                <p style="margin:0;color:#64748b;font-size:15px;line-height:24px;">Đơn hàng của bạn đã được bàn giao cho đơn vị vận chuyển.</p>
              </td>
            </tr>
            {BuildKeyValueRows(new[]
            {
                ("Mã đơn hàng", order.OrderCode),
                ("Đơn vị vận chuyển", tracking.Carrier),
                ("Mã vận đơn", tracking.TrackingNumber),
                ("Trạng thái", tracking.Status)
            })}
            """);
    }

    private EmailContent BuildShell(string title, string bodyRows, List<EmailInlineAsset>? inlineAssets = null)
    {
        var assets = inlineAssets ?? new List<EmailInlineAsset>();
        var logoUrl = ResolveLogoSource(assets) ?? GetLogoUrl();
        var html = $$"""
            <!doctype html>
            <html lang="vi">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width,initial-scale=1">
              <title>{{Html(title)}}</title>
              <style>
                @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&subset=vietnamese&display=swap');
                @media only screen and (max-width: 640px) {
                  .email-shell { padding: 0 !important; }
                  .email-card { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; border-left: 0 !important; border-right: 0 !important; }
                  .email-logo-wrap { padding: 20px 18px 16px !important; }
                  .email-logo { width: 190px !important; max-width: 190px !important; }
                  .email-hero { padding: 22px 18px !important; }
                  .email-hero h1 { font-size: 23px !important; line-height: 31px !important; }
                  .email-body { padding: 22px 18px !important; }
                  .summary-cell { display: block !important; width: auto !important; text-align: left !important; padding: 16px !important; }
                  .summary-total { border-top: 1px solid #dbeafe !important; }
                  .info-label, .info-value { display: block !important; width: auto !important; }
                  .info-label { padding-bottom: 4px !important; border-bottom: 0 !important; }
                  .info-value { padding-top: 0 !important; }
                  .product-table { min-width: 620px !important; }
                  .product-scroll { overflow-x: auto !important; -webkit-overflow-scrolling: touch !important; }
                  .product-name { font-size: 13px !important; line-height: 19px !important; }
                  .product-code { font-size: 11px !important; line-height: 16px !important; }
                  .product-image-wrap { width: 64px !important; height: 64px !important; }
                  .product-image { width: 52px !important; height: 52px !important; }
                  .money, .product-qty { white-space: nowrap !important; }
                  .total-label { width: auto !important; }
                  .email-footer { padding: 16px 18px !important; }
                }
              </style>
            </head>
            <body style="margin:0;background:#f3f6fb;font-family:'Montserrat','Segoe UI',Arial,sans-serif;color:#111827;font-weight:500;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="email-shell" style="background:#f3f6fb;padding:28px 12px;">
                <tr>
                  <td align="center">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="email-card" style="max-width:760px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #d8e2f3;box-shadow:0 18px 44px rgba(30,64,175,.09);">
                      <tr>
                        <td style="background:#ffffff;padding:0;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                            <tr>
                              <td class="email-logo-wrap" style="background:#ffffff;padding:24px 30px 20px;border-bottom:3px solid #e31b35;">
                                <img class="email-logo" src="{{Html(logoUrl)}}" alt="Huy Phát Electronics" width="220" style="display:block;width:220px;max-width:220px;height:auto;border:0;outline:none;text-decoration:none;">
                              </td>
                            </tr>
                            <tr>
                              <td class="email-hero" style="background:#365fcf;padding:24px 30px;">
                                <p style="margin:0;color:#edf4ff;font-size:12px;line-height:18px;font-weight:600;text-transform:uppercase;">Huy Phát Electronics</p>
                                <h1 style="margin:8px 0 0;color:#ffffff;font-size:27px;line-height:35px;font-weight:700;">{{Html(title)}}</h1>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td class="email-body" style="padding:28px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            {{bodyRows}}
                          </table>
                        </td>
                      </tr>
                      <tr>
                        <td class="email-footer" style="background:#f8fbff;padding:18px 28px;border-top:1px solid #d8e2f3;color:#667085;font-size:13px;line-height:22px;">
                          Email này được gửi tự động từ hệ thống Huy Phát Electronics. Nếu cần hỗ trợ, vui lòng phản hồi email này hoặc liên hệ bộ phận chăm sóc khách hàng.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """;
        return new EmailContent(html, assets);
    }

    private string BuildCustomerBlock(Order order)
    {
        return $"""
            <tr>
                <td style="padding-top:22px;">
                <h2 style="margin:0 0 12px;color:#111827;font-size:18px;line-height:24px;font-weight:700;">Thông tin giao hàng</h2>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #d8e2f3;border-radius:15px;overflow:hidden;">
                    {BuildInfoRow("Khách hàng", order.CustomerName)}
                    {BuildInfoRow("Số điện thoại", order.CustomerPhone)}
                    {BuildInfoRow("Email", order.CustomerEmail)}
                    {BuildInfoRow("Địa chỉ", CleanAddress(order.ShippingAddress))}
                    {BuildInfoRow("Thanh toán", FormatPaymentMethod(order.PaymentMethod))}
                    {BuildInfoRow("Vận chuyển", FormatShippingMethod(order.ShippingMethod))}
                    {BuildInfoRow("Ghi chú", order.CustomerNote)}
                </table>
                </td>
            </tr>
        """;
    }

    private string BuildAdminCustomerBlock(Order order)
    {
        return $"""
            <tr>
                <td style="padding-top:22px;">
                <h2 style="margin:0 0 12px;color:#111827;font-size:18px;line-height:24px;font-weight:700;">Thông tin xử lý đơn</h2>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #d8e2f3;border-radius:15px;overflow:hidden;">
                    {BuildInfoRow("Khách hàng", order.CustomerName)}
                    {BuildInfoRow("Số điện thoại", order.CustomerPhone)}
                    {BuildInfoRow("Email", order.CustomerEmail)}
                    {BuildInfoRow("Địa chỉ giao", CleanAddress(order.ShippingAddress))}
                    {BuildInfoRow("Phương thức thanh toán", FormatPaymentMethod(order.PaymentMethod))}
                    {BuildInfoRow("Phương thức vận chuyển", FormatShippingMethod(order.ShippingMethod))}
                    {BuildInfoRow("Mã giảm giá", order.VoucherCode)}
                    {BuildInfoRow("Ghi chú khách hàng", order.CustomerNote)}
                </table>
                </td>
            </tr>
        """;
    }

    private static string BuildAdminMetric(string label, string value, string background, string color)
    {
        return $"""
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:{background};border:1px solid #d8e2f3;border-radius:14px;">
              <tr>
                <td style="padding:13px 14px;">
                  <div style="color:{color};font-size:12px;line-height:18px;font-weight:700;text-transform:uppercase;">{Html(label)}</div>
                  <div style="margin-top:5px;color:#111827;font-size:14px;line-height:21px;font-weight:700;">{Html(value)}</div>
                </td>
              </tr>
            </table>
        """;
    }

    private string BuildItemsTable(Order order, List<EmailInlineAsset> assets)
    {
        var rows = new StringBuilder();
        var index = 0;
        foreach (var item in order.Items)
        {
            index++;
            var imageSrc = ResolveImageSource(item.Thumbnail, assets, $"product-{index}");
            var imageHtml = string.IsNullOrWhiteSpace(imageSrc)
                ? $"""
                    <div class="product-image-wrap" style="width:72px;height:72px;border-radius:14px;background:#ffffff;border:1px solid #d8e2f3;color:#365fcf;font-size:20px;font-weight:800;line-height:72px;text-align:center;">HP</div>
                    """
                : $"""
                    <span class="product-image-wrap" style="display:block;width:72px;height:72px;border-radius:14px;border:1px solid #e2e8f0;background:#ffffff;padding:6px;box-sizing:border-box;">
                      <img class="product-image" src="{Html(imageSrc)}" width="60" height="60" alt="{Html(item.ProductName)}" style="display:block;width:60px;height:60px;border:0;outline:none;text-decoration:none;object-fit:contain;background:#ffffff;">
                    </span>
                    """;

            rows.Append($"""
                <tr class="product-row">
                  <td class="product-main" style="padding:14px;border-top:1px solid #e2e8f0;color:#0f172a;">
                    <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                      <tr>
                        <td valign="top" style="width:82px;padding-right:12px;">{imageHtml}</td>
                        <td valign="top">
                          <div class="product-name" style="font-size:14px;line-height:21px;font-weight:700;color:#111827;">{Html(item.ProductName)}</div>
                          <div class="product-code" style="margin-top:5px;color:#64748b;font-size:12px;line-height:18px;font-weight:600;">Mã: {Html(item.ProductCode)}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td class="product-qty" align="center" style="width:52px;padding:14px;border-top:1px solid #e2e8f0;color:#111827;font-size:14px;font-weight:700;white-space:nowrap;">{item.Quantity}</td>
                  <td class="product-price money" align="right" style="width:110px;padding:14px;border-top:1px solid #e2e8f0;color:#111827;font-size:14px;font-weight:600;white-space:nowrap;">{FormatCurrency(item.Price)}</td>
                  <td class="product-total money" align="right" style="width:118px;padding:14px;border-top:1px solid #e2e8f0;color:#c8102e;font-size:14px;font-weight:800;white-space:nowrap;">{FormatCurrency(item.TotalPrice > 0 ? item.TotalPrice : item.Price * item.Quantity)}</td>
                </tr>
                """);
        }

        return $"""
            <tr>
              <td style="padding-top:22px;">
                <h2 style="margin:0 0 12px;color:#111827;font-size:18px;line-height:24px;font-weight:700;">Chi tiết sản phẩm</h2>
                <div class="product-scroll" style="width:100%;overflow-x:auto;border:1px solid #d8e2f3;border-radius:15px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="product-table" style="border-collapse:collapse;min-width:620px;">
                  <tr class="product-head" style="background:#f8fbff;">
                    <th align="left" style="padding:12px 14px;color:#365fcf;font-size:12px;text-transform:uppercase;font-weight:700;">Sản phẩm</th>
                    <th align="center" style="padding:12px 14px;color:#365fcf;font-size:12px;text-transform:uppercase;font-weight:700;">SL</th>
                    <th align="right" style="padding:12px 14px;color:#365fcf;font-size:12px;text-transform:uppercase;font-weight:700;">Đơn giá</th>
                    <th align="right" style="padding:12px 14px;color:#365fcf;font-size:12px;text-transform:uppercase;font-weight:700;">Thành tiền</th>
                  </tr>
                  {rows}
                </table>
                </div>
              </td>
            </tr>
            """;
    }

    private static string BuildTotalsTable(Order order)
    {
        return $"""
            <tr>
              <td style="padding-top:18px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  {BuildTotalRow("Tạm tính", order.SubTotal, false)}
                  {BuildTotalRow("Phí vận chuyển", order.ShippingFee, false)}
                  {BuildTotalRow("Giảm giá", -order.DiscountAmount, false)}
                  {BuildTotalRow("Tổng thanh toán", order.TotalAmount, true)}
                </table>
              </td>
            </tr>
            """;
    }

    private static string BuildInvoiceBlock(Order order)
    {
        if (!order.NeedInvoice)
            return string.Empty;

        return $"""
            <tr>
              <td style="padding-top:22px;">
                <h2 style="margin:0 0 12px;color:#111827;font-size:18px;line-height:24px;font-weight:700;">Thông tin xuất hóa đơn</h2>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #d8e2f3;border-radius:15px;overflow:hidden;">
                  {BuildInfoRow("Tên công ty", order.CompanyName)}
                  {BuildInfoRow("Mã số thuế", order.TaxCode)}
                  {BuildInfoRow("Địa chỉ hóa đơn", order.InvoiceAddress)}
                  {BuildInfoRow("Email nhận hóa đơn", order.InvoiceEmail)}
                </table>
              </td>
            </tr>
            """;
    }

    private static string BuildKeyValueRows(IEnumerable<(string Label, string Value)> rows)
    {
        return $"""
            <tr>
              <td style="padding-top:18px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #d8e2f3;border-radius:15px;overflow:hidden;">
                  {string.Concat(rows.Select(row => BuildInfoRow(row.Label, row.Value)))}
                </table>
              </td>
            </tr>
            """;
    }

    private static string BuildInfoRow(string label, string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        return $"""
            <tr>
              <td class="info-label" style="width:34%;padding:12px 14px;border-top:1px solid #e2e8f0;background:#f8fbff;color:#365fcf;font-size:13px;font-weight:700;">{Html(label)}</td>
              <td class="info-value" style="padding:12px 14px;border-top:1px solid #e2e8f0;color:#111827;font-size:14px;line-height:21px;font-weight:600;">{Html(value)}</td>
            </tr>
            """;
    }

    private static string BuildTotalRow(string label, decimal amount, bool strong)
    {
        return $"""
            <tr>
              <td class="total-label" align="right" style="padding:7px 12px;color:{(strong ? "#365fcf" : "#667085")};font-size:14px;font-weight:{(strong ? "800" : "600")};">{Html(label)}</td>
              <td class="total-value" align="right" style="width:180px;padding:7px 0;color:{(strong ? "#c8102e" : "#111827")};font-size:{(strong ? "18px" : "14px")};font-weight:{(strong ? "800" : "700")};">{FormatCurrency(amount)}</td>
            </tr>
            """;
    }

    private static string FormatPaymentMethod(string value)
    {
        return value.Trim().ToLowerInvariant() switch
        {
            "cod" => "Thanh toán khi nhận hàng",
            "bank" => "Chuyển khoản ngân hàng",
            "momo" => "Ví MoMo",
            "online" => "Thanh toán online",
            "vnpay" => "VNPay",
            _ => value
        };
    }

    private static string FormatShippingMethod(string value)
    {
        return value.Trim().ToLowerInvariant() switch
        {
            "pickup" => "Nhận tại cửa hàng",
            "inner_city" => "Giao hàng tiêu chuẩn 5 - 7 ngày",
            "nationwide" => "GIAO NHANH 3 - 5 ngày",
            _ => value
        };
    }

    private static string FormatOrderStatus(string value)
    {
        return value.Trim().ToLowerInvariant() switch
        {
            "pending" => "Chờ xác nhận",
            "confirmed" => "Đã xác nhận",
            "processing" => "Đang xử lý",
            "shipped" => "Đang giao",
            "delivered" => "Đã giao",
            "cancelled" => "Đã hủy",
            _ => value
        };
    }

    private static string DescribeCampaignScope(string value)
    {
        return value.Trim().ToLowerInvariant() switch
        {
            "category" => "Theo danh mục sản phẩm",
            "brand" => "Theo thương hiệu",
            "variant" => "Theo phân loại sản phẩm",
            "product" => "Theo sản phẩm",
            _ => "Theo chương trình khuyến mãi"
        };
    }

    private static string DescribeCampaignCondition(MarketingCampaign campaign)
    {
        var parts = new List<string>();
        if (campaign.MinQuantity > 0)
            parts.Add($"Áp dụng từ {campaign.MinQuantity} sản phẩm");
        if (campaign.VipOnly)
            parts.Add("Dành cho khách VIP");
        if (campaign.IsFlashSale)
            parts.Add("Flash sale có giới hạn thời gian");

        return parts.Count == 0 ? "Áp dụng theo điều kiện của chương trình." : string.Join(". ", parts) + ".";
    }

    private static string FormatDateRange(DateTime startDate, DateTime endDate)
    {
        var culture = CultureInfo.GetCultureInfo("vi-VN");
        return $"{startDate.ToLocalTime().ToString("HH:mm dd/MM/yyyy", culture)} - {endDate.ToLocalTime().ToString("HH:mm dd/MM/yyyy", culture)}";
    }

    private static string CleanAddress(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        return string.Join(", ", value
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(part => !part.Equals("Không áp dụng theo mô hình hành chính 2025", StringComparison.OrdinalIgnoreCase)));
    }

    private Dictionary<string, string> BuildDefaultMergeTags(string email, Dictionary<string, string>? extraTags)
    {
        var frontendBaseUrl = GetSetting("Frontend:BaseUrl")?.TrimEnd('/') ?? "https://huyphatelectronics.com";
        var apiBaseUrl = (GetSetting("Api:BaseUrl") ?? GetSetting("Backend:BaseUrl") ?? frontendBaseUrl).TrimEnd('/');
        var tags = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["customer_email"] = email,
            ["email"] = email,
            ["company_name"] = "Huy Phát Electronics",
            ["hotline"] = "0866 616 878",
            ["website_url"] = frontendBaseUrl,
            ["logo_url"] = GetLogoUrl(),
            ["unsubscribe_url"] = $"{apiBaseUrl}/api/newsletter/unsubscribe?email={Uri.EscapeDataString(email)}",
            ["today"] = DateTime.Now.ToString("dd/MM/yyyy", CultureInfo.GetCultureInfo("vi-VN"))
        };

        if (extraTags is not null)
        {
            foreach (var item in extraTags)
            {
                if (!string.IsNullOrWhiteSpace(item.Key))
                    tags[item.Key.Trim()] = item.Value ?? string.Empty;
            }
        }

        return tags;
    }

    private static string ApplyMergeTags(string value, IReadOnlyDictionary<string, string> tags)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var result = value;
        foreach (var tag in tags)
        {
            result = result.Replace("{{" + tag.Key + "}}", tag.Value, StringComparison.OrdinalIgnoreCase);
        }

        return result;
    }

    private static string TextToHtml(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var paragraphs = value
            .Replace("\r\n", "\n")
            .Split('\n', StringSplitOptions.TrimEntries)
            .Where(line => !string.IsNullOrWhiteSpace(line))
            .Select(line => $"<p style=\"margin:0 0 12px;\">{Html(line)}</p>");

        return string.Concat(paragraphs);
    }

    private static string FormatCurrency(decimal value)
    {
        return string.Create(CultureInfo.GetCultureInfo("vi-VN"), $"{value:N0} đ");
    }

    private static string Html(string? value)
    {
        return WebUtility.HtmlEncode(value ?? string.Empty);
    }
}
