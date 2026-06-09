using Microsoft.AspNetCore.Authorization;
using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using KingCommerce.API.DTOs.Order;
using KingCommerce.API.Helpers;
using KingCommerce.API.Services;
using System.Security.Claims;

namespace KingCommerce.API.Controllers;

[Authorize]
[ApiController]
[Route("api/v{version:apiVersion}/[controller]")]
[ApiVersion("1.0")]
public class OrderController : ControllerBase
{
    private readonly OrderService _orderService;

    public OrderController(OrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetOrder(Guid id)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null)
            return NotFound(new { message = "Order not found" });

        return Ok(order);
    }

    [HttpGet("code/{orderCode}")]
    public async Task<IActionResult> GetOrderByCode(string orderCode)
    {
        var order = await _orderService.GetOrderByCodeAsync(orderCode);
        if (order == null)
            return NotFound(new { message = "Order not found" });

        return Ok(order);
    }

    [HttpGet]
    public async Task<IActionResult> GetUserOrders()
    {
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
        var orders = await _orderService.GetUserOrdersAsync(userId);
        return Ok(orders);
    }

    [HttpPost]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderDto dto)
    {
        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
            var order = await _orderService.CreateOrderAsync(userId, dto);
            return Created($"/api/v1/Order/{order.Id}", order);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [AllowAnonymous]
    [HttpPost("/api/orders/checkout")]
    public async Task<IActionResult> CreateCheckoutOrder([FromBody] CheckoutOrderDto dto)
    {
        try
        {
            var userIdValue = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userId = Guid.TryParse(userIdValue, out var parsedUserId) ? parsedUserId : (Guid?)null;
            var order = await _orderService.CreateCheckoutOrderAsync(dto, userId);
            return Created($"/api/orders/checkout/{order.OrderCode}", order);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [AllowAnonymous]
    [HttpPost("/api/orders/checkout/validate")]
    public async Task<IActionResult> ValidateCheckoutOrder([FromBody] CheckoutOrderDto dto)
    {
        var validation = await _orderService.ValidateCheckoutAsync(dto);
        return Ok(validation);
    }

    [AllowAnonymous]
    [HttpGet("/api/orders/checkout/{orderCode}")]
    public async Task<IActionResult> GetCheckoutOrder(string orderCode)
    {
        return await GetOrderByCode(orderCode);
    }

    [HttpPut("{id}/status")]
    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Warehouse")]
    public async Task<IActionResult> UpdateOrderStatus(
        Guid id,
        [FromBody] dynamic request)
    {
        try
        {
            var newStatus = (string)request.status;
            var order = await _orderService.UpdateOrderStatusAsync(id, newStatus);
            return Ok(order);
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

    [HttpPut("{id}/cancel")]
    public async Task<IActionResult> CancelMyOrder(Guid id)
    {
        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
            var order = await _orderService.CancelUserOrderAsync(userId, id);
            return Ok(order);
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

    [HttpPut("{id}/payment-status")]
    [Authorize(Roles = "SuperAdmin,Admin,Director,Accountant")]
    public async Task<IActionResult> UpdatePaymentStatus(
        Guid id,
        [FromBody] dynamic request)
    {
        try
        {
            var newStatus = (string)request.paymentStatus;
            var order = await _orderService.UpdatePaymentStatusAsync(id, newStatus);
            return Ok(order);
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

    [HttpGet("search/all")]
    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Warehouse")]
    public async Task<IActionResult> SearchAllOrders(
        [FromQuery] string? orderCode = null,
        [FromQuery] string? status = null,
        [FromQuery] string? paymentStatus = null,
        [FromQuery] DateTime? fromDate = null,
        [FromQuery] DateTime? toDate = null,
        [FromQuery] decimal? minAmount = null,
        [FromQuery] decimal? maxAmount = null,
        [FromQuery] string sortBy = "newest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = new OrderQueryParams
        {
            OrderCode = orderCode,
            Status = status,
            PaymentStatus = paymentStatus,
            FromDate = fromDate,
            ToDate = toDate,
            MinAmount = minAmount,
            MaxAmount = maxAmount,
            SortBy = sortBy,
            Page = page,
            PageSize = pageSize
        };

        var result = await _orderService.SearchAsync(query);
        return Ok(
            ApiResponse<PagedResult<OrderDto>>.Ok(
                result,
                "Orders searched successfully"
            )
        );
    }

    [HttpGet("search/my-orders")]
    public async Task<IActionResult> SearchMyOrders(
        [FromQuery] string? orderCode = null,
        [FromQuery] string? status = null,
        [FromQuery] string? paymentStatus = null,
        [FromQuery] DateTime? fromDate = null,
        [FromQuery] DateTime? toDate = null,
        [FromQuery] decimal? minAmount = null,
        [FromQuery] decimal? maxAmount = null,
        [FromQuery] string sortBy = "newest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");

        var query = new OrderQueryParams
        {
            OrderCode = orderCode,
            Status = status,
            PaymentStatus = paymentStatus,
            FromDate = fromDate,
            ToDate = toDate,
            MinAmount = minAmount,
            MaxAmount = maxAmount,
            SortBy = sortBy,
            Page = page,
            PageSize = pageSize
        };

        var result = await _orderService.SearchByUserIdAsync(userId, query);
        return Ok(
            ApiResponse<PagedResult<OrderDto>>.Ok(
                result,
                "Your orders searched successfully"
            )
        );
    }
}
