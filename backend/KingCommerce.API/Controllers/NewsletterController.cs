using System.Net.Mail;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/newsletter")]
public class NewsletterController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public NewsletterController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpPost("subscribe")]
    public async Task<IActionResult> Subscribe([FromBody] NewsletterSubscribeDto dto)
    {
        var email = NormalizeEmail(dto.Email);
        if (email is null)
            return BadRequest(new { message = "Email không hợp lệ." });

        var subscriber = await _context.NewsletterSubscribers
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(x => x.Email == email);

        if (subscriber is null)
        {
            subscriber = new NewsletterSubscriber
            {
                Email = email,
                Phone = dto.Phone?.Trim() ?? string.Empty,
                FullName = dto.FullName?.Trim() ?? string.Empty,
                Source = string.IsNullOrWhiteSpace(dto.Source) ? "footer" : dto.Source.Trim(),
                Preferences = string.IsNullOrWhiteSpace(dto.Preferences) ? "quote,promotion,newsletter" : dto.Preferences.Trim(),
                ConsentText = "Đồng ý nhận thông tin tư vấn, báo giá và khuyến mãi từ Huy Phát Electronics.",
                ConsentAt = DateTime.UtcNow,
                Status = "Subscribed"
            };
            _context.NewsletterSubscribers.Add(subscriber);
        }
        else
        {
            subscriber.IsDeleted = false;
            subscriber.Status = "Subscribed";
            subscriber.Phone = dto.Phone?.Trim() ?? subscriber.Phone;
            subscriber.FullName = dto.FullName?.Trim() ?? subscriber.FullName;
            subscriber.Source = string.IsNullOrWhiteSpace(dto.Source) ? subscriber.Source : dto.Source.Trim();
            subscriber.Preferences = string.IsNullOrWhiteSpace(dto.Preferences) ? subscriber.Preferences : dto.Preferences.Trim();
            subscriber.ConsentAt = DateTime.UtcNow;
            subscriber.UnsubscribedAt = null;
            subscriber.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return Ok(new { message = "Đăng ký nhận thông tin thành công.", subscriber.Email, subscriber.Status });
    }

    [HttpGet("unsubscribe")]
    public async Task<IActionResult> Unsubscribe([FromQuery] string email)
    {
        var normalized = NormalizeEmail(email);
        if (normalized is null)
            return BadRequest("Email không hợp lệ.");

        var subscriber = await _context.NewsletterSubscribers.FirstOrDefaultAsync(x => x.Email == normalized);
        if (subscriber is not null)
        {
            subscriber.Status = "Unsubscribed";
            subscriber.UnsubscribedAt = DateTime.UtcNow;
            subscriber.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        return Content("Bạn đã hủy đăng ký nhận email từ Huy Phát Electronics.", "text/plain; charset=utf-8");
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
}

public class NewsletterSubscribeDto
{
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Source { get; set; } = "footer";
    public string Preferences { get; set; } = "quote,promotion,newsletter";
}
