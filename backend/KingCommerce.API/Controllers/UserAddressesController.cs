using System.Security.Claims;
using KingCommerce.API.DTOs.UserAddress;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KingCommerce.API.Controllers;

[Authorize]
[ApiController]
[Route("api/addresses")]
[Route("api/Addresses")]
public class UserAddressesController : ControllerBase
{
    private readonly UserAddressService _addressService;

    public UserAddressesController(UserAddressService addressService)
    {
        _addressService = addressService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAddresses()
    {
        var addresses = await _addressService.GetByUserIdAsync(GetUserId());
        return Ok(addresses);
    }

    [HttpGet("default")]
    public async Task<IActionResult> GetDefaultAddress()
    {
        var address = await _addressService.GetDefaultAddressAsync(GetUserId());
        return address == null ? NotFound(new { message = "Default address not found" }) : Ok(address);
    }

    [HttpPost]
    public async Task<IActionResult> CreateAddress([FromBody] CreateUserAddressDto dto)
    {
        var address = await _addressService.CreateAsync(GetUserId(), dto);
        return Created($"/api/addresses/{address.Id}", address);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateAddress(Guid id, [FromBody] CreateUserAddressDto dto)
    {
        try
        {
            var address = await _addressService.UpdateAsync(GetUserId(), id, dto);
            return Ok(address);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/set-default")]
    public async Task<IActionResult> SetDefaultAddress(Guid id)
    {
        try
        {
            var address = await _addressService.SetDefaultAsync(GetUserId(), id);
            return Ok(address);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteAddress(Guid id)
    {
        try
        {
            await _addressService.DeleteAsync(GetUserId(), id);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    private Guid GetUserId()
    {
        return Guid.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "");
    }
}
