using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using KingCommerce.API.DTOs.Voucher;
using KingCommerce.API.Services;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VoucherController : ControllerBase
{
    private readonly VoucherService _voucherService;

    public VoucherController(VoucherService voucherService)
    {
        _voucherService = voucherService;
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetVoucher(Guid id)
    {
        var voucher = await _voucherService.GetByIdAsync(id);
        if (voucher == null)
            return NotFound(new { message = "Voucher not found" });

        return Ok(voucher);
    }

    [HttpGet("code/{code}")]
    public async Task<IActionResult> GetVoucherByCode(string code)
    {
        var voucher = await _voucherService.GetByCodeAsync(code);
        if (voucher == null)
            return NotFound(new { message = "Voucher not found" });

        return Ok(voucher);
    }

    [HttpGet]
    public async Task<IActionResult> GetActiveVouchers()
    {
        var vouchers = await _voucherService.GetActiveVouchersAsync();
        return Ok(vouchers);
    }

    [Authorize]
    [HttpGet("admin")]
    public async Task<IActionResult> GetAllVouchers()
    {
        var vouchers = await _voucherService.GetAllAsync();
        return Ok(vouchers);
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateVoucher([FromBody] CreateVoucherDto dto)
    {
        try
        {
            var voucher = await _voucherService.CreateAsync(dto);
            return Created($"/api/Voucher/{voucher.Id}", voucher);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateVoucher(Guid id, [FromBody] CreateVoucherDto dto)
    {
        try
        {
            var voucher = await _voucherService.UpdateAsync(id, dto);
            return Ok(voucher);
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

    [HttpPost("validate")]
    public async Task<IActionResult> ValidateVoucher([FromBody] ValidateVoucherDto request)
    {
        try
        {
            var result = await _voucherService.ValidateVoucherAsync(request);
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

    [Authorize]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteVoucher(Guid id)
    {
        try
        {
            await _voucherService.DeleteAsync(id);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }
}
