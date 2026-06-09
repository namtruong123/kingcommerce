using System.Security.Claims;
using KingCommerce.API.DTOs.OrderTracking;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/orders")]
[Route("api/Orders")]
public class OrderTrackingController : ControllerBase
{
    private readonly OrderTrackingService _trackingService;

    public OrderTrackingController(OrderTrackingService trackingService)
    {
        _trackingService = trackingService;
    }

    [HttpGet("{id:guid}/tracking")]
    [Authorize]
    public async Task<IActionResult> GetTracking(Guid id)
    {
        try
        {
            var userId = GetUserId();
            var tracking = await _trackingService.GetOrderTrackingAsync(id, userId);
            return Ok(tracking);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Forbid(ex.Message);
        }
    }

    [HttpPost("{id:guid}/tracking")]
    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Warehouse")]
    public async Task<IActionResult> UpdateTracking(Guid id, [FromBody] UpdateOrderTrackingDto dto)
    {
        try
        {
            var tracking = await _trackingService.UpdateOrderTrackingAsync(id, dto);
            return Ok(tracking);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/tracking/events")]
    [Authorize(Roles = "SuperAdmin,Admin,Director,Manager,Warehouse")]
    public async Task<IActionResult> AddTrackingEvent(Guid id, [FromBody] CreateTrackingEventDto dto)
    {
        try
        {
            var trackingEvent = await _trackingService.AddTrackingEventAsync(id, dto);
            return Created($"/api/orders/{id}/tracking", trackingEvent);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    private Guid GetUserId()
    {
        var value = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.Parse(value ?? "");
    }
}
