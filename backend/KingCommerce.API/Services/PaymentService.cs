using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Notification;
using KingCommerce.API.DTOs.Payment;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Services;

public class PaymentService
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly NotificationService _notificationService;
    private readonly EmailService _emailService;
    private readonly ILogger<PaymentService> _logger;

    public PaymentService(
        ApplicationDbContext context,
        IConfiguration configuration,
        NotificationService notificationService,
        EmailService emailService,
        ILogger<PaymentService> logger)
    {
        _context = context;
        _configuration = configuration;
        _notificationService = notificationService;
        _emailService = emailService;
        _logger = logger;
    }

    public async Task<PaymentResultDto> InitiatePaymentAsync(InitiatePaymentDto dto, string clientIp)
    {
        var method = NormalizeMethod(dto.Method);
        var order = await _context.Orders
            .Include(x => x.Items)
            .FirstOrDefaultAsync(x => x.Id == dto.OrderId);

        if (order == null)
            throw new KeyNotFoundException("Order not found");

        if (order.TotalAmount <= 0)
            throw new InvalidOperationException("Order amount is invalid");

        var transaction = new PaymentTransaction
        {
            OrderId = order.Id,
            Provider = method,
            TransactionCode = $"{method.ToUpperInvariant()}-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100000, 999999)}",
            Amount = order.TotalAmount,
            Status = method == "cod" ? "PendingConfirmation" : "Pending"
        };

        if (method == "cod" || method == "bank")
        {
            order.PaymentMethod = method;
            order.Status = OrderStatus.Confirmed;
            order.PaymentStatus = PaymentStatus.Pending;
            order.UpdatedAt = DateTime.UtcNow;

            _context.PaymentTransactions.Add(transaction);
            await _context.SaveChangesAsync();
            await NotifyOrderConfirmedAsync(order, transaction);

            return Map(transaction, order, null, "Order confirmed. Payment will be reconciled manually.");
        }

        if (method != "vnpay")
            throw new InvalidOperationException("Unsupported payment method");

        order.PaymentMethod = "vnpay";
        order.PaymentStatus = PaymentStatus.Pending;
        order.UpdatedAt = DateTime.UtcNow;

        _context.PaymentTransactions.Add(transaction);
        await _context.SaveChangesAsync();

        var paymentUrl = BuildVnPayUrl(order, transaction, dto.ReturnUrl, clientIp);
        return Map(transaction, order, paymentUrl, "VNPay payment URL created.");
    }

    public async Task<PaymentResultDto> ProcessVnPayCallbackAsync(IQueryCollection query)
    {
        if (!VerifyVnPaySignature(query))
            throw new InvalidOperationException("Invalid VNPay signature");

        var transactionCode = query.TryGetValue("vnp_TxnRef", out var txnRef)
            ? txnRef.ToString()
            : string.Empty;

        var transaction = await _context.PaymentTransactions
            .Include(x => x.Order)
            .FirstOrDefaultAsync(x => x.TransactionCode == transactionCode);

        if (transaction == null)
            throw new KeyNotFoundException("Payment transaction not found");

        var responseCode = query.TryGetValue("vnp_ResponseCode", out var code)
            ? code.ToString()
            : string.Empty;

        if (responseCode == "00")
        {
            transaction.Status = "Paid";
            transaction.Order.PaymentStatus = PaymentStatus.Paid;
            transaction.Order.Status = OrderStatus.Confirmed;
        }
        else
        {
            transaction.Status = "Failed";
            transaction.Order.PaymentStatus = PaymentStatus.Failed;
        }

        transaction.UpdatedAt = DateTime.UtcNow;
        transaction.Order.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        if (responseCode == "00")
            await NotifyPaymentPaidAsync(transaction.Order, transaction);

        return Map(transaction, transaction.Order, null, responseCode == "00" ? "Payment successful." : "Payment failed.");
    }

    public async Task<PaymentResultDto> VerifyPaymentAsync(Guid id)
    {
        var transaction = await _context.PaymentTransactions
            .Include(x => x.Order)
            .FirstOrDefaultAsync(x => x.Id == id || x.OrderId == id);

        if (transaction == null)
            throw new KeyNotFoundException("Payment transaction not found");

        return Map(transaction, transaction.Order);
    }

    private string BuildVnPayUrl(Order order, PaymentTransaction transaction, string? returnUrl, string clientIp)
    {
        var baseUrl = _configuration["VNPay:PaymentUrl"] ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
        var tmnCode = _configuration["VNPay:TmnCode"] ?? _configuration["VNPay:MerchantId"] ?? string.Empty;
        var secretKey = _configuration["VNPay:HashSecret"] ?? _configuration["VNPay:SecretKey"] ?? string.Empty;
        var callbackUrl = returnUrl
            ?? _configuration["VNPay:ReturnUrl"]
            ?? "http://localhost:5171/api/payments/callback";

        if (string.IsNullOrWhiteSpace(tmnCode) || string.IsNullOrWhiteSpace(secretKey))
            throw new InvalidOperationException("VNPay configuration is missing TmnCode/MerchantId or HashSecret/SecretKey");

        var pay = new SortedDictionary<string, string>(StringComparer.Ordinal)
        {
            ["vnp_Version"] = "2.1.0",
            ["vnp_Command"] = "pay",
            ["vnp_TmnCode"] = tmnCode,
            ["vnp_Amount"] = ((long)(order.TotalAmount * 100)).ToString(CultureInfo.InvariantCulture),
            ["vnp_CreateDate"] = DateTime.UtcNow.AddHours(7).ToString("yyyyMMddHHmmss"),
            ["vnp_CurrCode"] = "VND",
            ["vnp_IpAddr"] = string.IsNullOrWhiteSpace(clientIp) ? "127.0.0.1" : clientIp,
            ["vnp_Locale"] = "vn",
            ["vnp_OrderInfo"] = $"Thanh toan don hang {order.OrderCode}",
            ["vnp_OrderType"] = "other",
            ["vnp_ReturnUrl"] = callbackUrl,
            ["vnp_TxnRef"] = transaction.TransactionCode
        };

        var query = string.Join("&", pay.Select(item => $"{Uri.EscapeDataString(item.Key)}={Uri.EscapeDataString(item.Value)}"));
        var secureHash = HmacSha512(secretKey, query);

        return $"{baseUrl}?{query}&vnp_SecureHash={secureHash}";
    }

    private bool VerifyVnPaySignature(IQueryCollection query)
    {
        var secretKey = _configuration["VNPay:HashSecret"] ?? _configuration["VNPay:SecretKey"] ?? string.Empty;
        if (string.IsNullOrWhiteSpace(secretKey))
            return false;

        if (!query.TryGetValue("vnp_SecureHash", out var providedHash))
            return false;

        var data = new SortedDictionary<string, string>(StringComparer.Ordinal);
        foreach (var item in query)
        {
            if (item.Key.Equals("vnp_SecureHash", StringComparison.OrdinalIgnoreCase) ||
                item.Key.Equals("vnp_SecureHashType", StringComparison.OrdinalIgnoreCase))
                continue;

            if (item.Key.StartsWith("vnp_", StringComparison.OrdinalIgnoreCase))
                data[item.Key] = item.Value.ToString();
        }

        var rawData = string.Join("&", data.Select(item => $"{Uri.EscapeDataString(item.Key)}={Uri.EscapeDataString(item.Value)}"));
        var expectedHash = HmacSha512(secretKey, rawData);
        return expectedHash.Equals(providedHash.ToString(), StringComparison.OrdinalIgnoreCase);
    }

    private static string NormalizeMethod(string value)
    {
        var method = value.Trim().ToLowerInvariant();
        return method switch
        {
            "online" => "vnpay",
            "vn-pay" => "vnpay",
            "cash" => "cod",
            _ => method
        };
    }

    private static string HmacSha512(string key, string input)
    {
        var keyBytes = Encoding.UTF8.GetBytes(key);
        var inputBytes = Encoding.UTF8.GetBytes(input);
        using var hmac = new HMACSHA512(keyBytes);
        return Convert.ToHexString(hmac.ComputeHash(inputBytes)).ToLowerInvariant();
    }

    private static PaymentResultDto Map(PaymentTransaction transaction, Order order, string? paymentUrl = null, string? message = null)
    {
        return new PaymentResultDto
        {
            Id = transaction.Id,
            OrderId = order.Id,
            OrderCode = order.OrderCode,
            Provider = transaction.Provider,
            TransactionCode = transaction.TransactionCode,
            Amount = transaction.Amount,
            Status = transaction.Status,
            PaymentUrl = paymentUrl,
            Message = message
        };
    }

    private async Task NotifyOrderConfirmedAsync(Order order, PaymentTransaction transaction)
    {
        if (order.UserId.HasValue)
        {
            await _notificationService.CreateAsync(new CreateNotificationDto
            {
                UserId = order.UserId,
                Type = "OrderConfirmed",
                Title = $"Don hang {order.OrderCode} da duoc xac nhan",
                Message = "Huy Phat da ghi nhan don hang va se lien he xu ly giao hang.",
                Data = System.Text.Json.JsonSerializer.Serialize(new { orderId = order.Id, transactionId = transaction.Id })
            });
        }

        await TrySendEmailAsync(
            () => _emailService.SendOrderConfirmationAsync(order),
            order.OrderCode,
            "order confirmation");
    }

    private async Task NotifyPaymentPaidAsync(Order order, PaymentTransaction transaction)
    {
        if (order.UserId.HasValue)
        {
            await _notificationService.CreateAsync(new CreateNotificationDto
            {
                UserId = order.UserId,
                Type = "PaymentReceived",
                Title = $"Thanh toan thanh cong {order.OrderCode}",
                Message = "Thanh toan da duoc xac nhan tu cong thanh toan.",
                Data = System.Text.Json.JsonSerializer.Serialize(new { orderId = order.Id, transactionId = transaction.Id })
            });
        }

        await TrySendEmailAsync(
            () => _emailService.SendPaymentReceiptAsync(order, transaction),
            order.OrderCode,
            "payment receipt");
    }

    private async Task TrySendEmailAsync(Func<Task> sendEmail, string orderCode, string emailType)
    {
        try
        {
            await sendEmail();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Email notification failed but payment flow continued. OrderCode={OrderCode}, EmailType={EmailType}", orderCode, emailType);
        }
    }
}
