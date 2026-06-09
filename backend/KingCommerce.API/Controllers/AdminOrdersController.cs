using KingCommerce.API.DTOs.Order;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.Helpers;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KingCommerce.API.Controllers;

[Authorize]
[ApiController]
[Route("api/admin/orders")]
public class AdminOrdersController : ControllerBase
{
    private readonly OrderService _orderService;

    public AdminOrdersController(OrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet]
    [HasPermission("order.view")]
    public async Task<IActionResult> GetOrders(
        [FromQuery] string? orderCode = null,
        [FromQuery] string? status = null,
        [FromQuery] string? paymentStatus = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        var result = await _orderService.SearchAsync(new OrderQueryParams
        {
            OrderCode = orderCode,
            Status = status,
            PaymentStatus = paymentStatus,
            Page = page,
            PageSize = pageSize,
            SortBy = "newest"
        });

        return Ok(new
        {
            data = result.Items,
            totalCount = result.TotalItems,
            pageNumber = result.Page,
            pageSize = result.PageSize,
            pageCount = result.TotalPages
        });
    }

    [HttpGet("{id}")]
    [HasPermission("order.view")]
    public async Task<ActionResult<OrderDto>> GetOrder(Guid id)
    {
        var order = await _orderService.GetOrderByIdAsync(id);
        if (order == null)
            return NotFound(new { message = "Order not found" });

        return Ok(order);
    }

    [HttpPut("{id}/status")]
    [HasPermission("order.update")]
    public async Task<ActionResult<OrderDto>> UpdateStatus(Guid id, [FromBody] UpdateOrderStatusDto dto)
    {
        try
        {
            var order = await _orderService.UpdateOrderStatusAsync(id, dto.Status);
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
    [HasPermission("payment.update")]
    public async Task<ActionResult<OrderDto>> UpdatePaymentStatus(Guid id, [FromBody] UpdatePaymentStatusDto dto)
    {
        try
        {
            var order = await _orderService.UpdatePaymentStatusAsync(id, dto.PaymentStatus);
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

    [HttpDelete("{id}")]
    [HasPermission("order.delete")]
    public async Task<IActionResult> DeleteOrder(Guid id)
    {
        try
        {
            await _orderService.DeleteAsync(id);
            return Ok(new { message = "Order deleted successfully" });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}

public class UpdateOrderStatusDto
{
    public string Status { get; set; } = string.Empty;
}

public class UpdatePaymentStatusDto
{
    public string PaymentStatus { get; set; } = string.Empty;
}
