using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using KingCommerce.API.DTOs.UserAddress;
using KingCommerce.API.Services;
using System.Security.Claims;

namespace KingCommerce.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AddressController : ControllerBase
{
    private readonly UserAddressService _addressService;

    public AddressController(UserAddressService addressService)
    {
        _addressService = addressService;
    }

    [HttpGet]
    public async Task<IActionResult> GetUserAddresses()
    {
        var userId = Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
        var addresses = await _addressService.GetByUserIdAsync(userId);
        return Ok(addresses);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetAddress(Guid id)
    {
        var userId = GetUserId();
        var address = (await _addressService.GetByUserIdAsync(userId)).FirstOrDefault(a => a.Id == id);
        if (address == null)
            return NotFound(new { message = "Address not found" });

        return Ok(address);
    }

    [HttpPost]
    public async Task<IActionResult> CreateAddress([FromBody] CreateUserAddressDto dto)
    {
        var userId = GetUserId();
        var address = await _addressService.CreateAsync(userId, dto);
        return Created($"/api/Address/{address.Id}", address);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateAddress(Guid id, [FromBody] CreateUserAddressDto dto)
    {
        try
        {
            var userId = GetUserId();
            var address = await _addressService.UpdateAsync(userId, id, dto);
            return Ok(address);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Address not found" });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteAddress(Guid id)
    {
        try
        {
            var userId = GetUserId();
            await _addressService.DeleteAsync(userId, id);
            return Ok(new { message = "Address deleted successfully" });
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Address not found" });
        }
    }

    [HttpPost("{id}/set-default")]
    public async Task<IActionResult> SetDefault(Guid id)
    {
        try
        {
            var userId = GetUserId();
            var address = await _addressService.SetDefaultAsync(userId, id);
            return Ok(address);
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { message = "Address not found" });
        }
    }

    private Guid GetUserId()
    {
        return Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
    }
}
