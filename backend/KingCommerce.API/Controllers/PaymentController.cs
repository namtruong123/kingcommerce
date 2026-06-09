using KingCommerce.API.DTOs.Payment;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/payments")]
public class PaymentController : ControllerBase
{
    private readonly PaymentService _paymentService;
    private readonly IConfiguration _configuration;

    public PaymentController(PaymentService paymentService, IConfiguration configuration)
    {
        _paymentService = paymentService;
        _configuration = configuration;
    }

    [HttpPost("initiate")]
    [AllowAnonymous]
    public async Task<IActionResult> Initiate([FromBody] InitiatePaymentDto dto)
    {
        try
        {
            var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
            var result = await _paymentService.InitiatePaymentAsync(dto, clientIp);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("callback")]
    [AllowAnonymous]
    public async Task<IActionResult> VnPayCallback()
    {
        try
        {
            var result = await _paymentService.ProcessVnPayCallbackAsync(Request.Query);
            var frontendUrl = GetFrontendUrl();
            var redirectPath = result.Status.Equals("Paid", StringComparison.OrdinalIgnoreCase)
                ? $"{frontendUrl}/payment/success?orderCode={Uri.EscapeDataString(result.OrderCode)}&transactionId={result.Id}"
                : $"{frontendUrl}/payment/failed?orderCode={Uri.EscapeDataString(result.OrderCode)}&transactionId={result.Id}";

            return Redirect(redirectPath);
        }
        catch
        {
            return Redirect($"{GetFrontendUrl()}/payment/failed");
        }
    }

    [HttpPost("callback")]
    [AllowAnonymous]
    public async Task<IActionResult> Webhook()
    {
        try
        {
            var result = await _paymentService.ProcessVnPayCallbackAsync(Request.Query);
            return Ok(result);
        }
        catch (Exception ex) when (ex is KeyNotFoundException or InvalidOperationException)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> Get(Guid id)
    {
        try
        {
            var result = await _paymentService.VerifyPaymentAsync(id);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    private string GetFrontendUrl()
    {
        return (_configuration["Frontend:BaseUrl"]
            ?? _configuration["ClientApp:BaseUrl"]
            ?? "http://localhost:3000").TrimEnd('/');
    }
}
