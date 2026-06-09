using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using KingCommerce.API.DTOs.Wishlist;
using KingCommerce.API.Services;
using System.Security.Claims;

namespace KingCommerce.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class WishlistController : ControllerBase
{
    private readonly WishlistService _wishlistService;

    public WishlistController(WishlistService wishlistService)
    {
        _wishlistService = wishlistService;
    }

    [HttpGet]
    public async Task<IActionResult> GetWishlist()
    {
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
        var wishlist = await _wishlistService.GetWishlistAsync(userId);
        return Ok(wishlist);
    }

    [HttpPost("add")]
    public async Task<IActionResult> AddToWishlist([FromBody] AddToWishlistDto dto)
    {
        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
            var result = await _wishlistService.AddToWishlistAsync(userId, dto);
            return Created("/api/Wishlist", result);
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

    [HttpPost("remove/{productId}")]
    public async Task<IActionResult> RemoveFromWishlist(Guid productId)
    {
        try
        {
            var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
            await _wishlistService.RemoveFromWishlistAsync(userId, productId);
            return Ok(new { message = "Item removed from wishlist" });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}
