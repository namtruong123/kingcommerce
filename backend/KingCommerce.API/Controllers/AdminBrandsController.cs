using KingCommerce.API.Data;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.DTOs.Admin;
using KingCommerce.API.DTOs.Catalog;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/brands")]
public class AdminBrandsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminBrandsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    [HasPermission("product.view")]
    public async Task<ActionResult<List<BrandDto>>> GetAll()
    {
        return await _context.Brands
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.Name)
            .Select(x => new BrandDto { Id = x.Id, Name = x.Name, Slug = x.Slug, Logo = x.Logo })
            .ToListAsync();
    }

    [HttpPost]
    [HasPermission("product.update")]
    public async Task<ActionResult<BrandDto>> Create(BrandUpsertDto dto)
    {
        var brand = new Brand
        {
            Name = dto.Name.Trim(),
            Slug = string.IsNullOrWhiteSpace(dto.Slug) ? SlugHelper.Create(dto.Name) : SlugHelper.Create(dto.Slug),
            Logo = dto.Logo
        };

        _context.Brands.Add(brand);
        await _context.SaveChangesAsync();

        return Ok(ToDto(brand));
    }

    [HttpPut("{id:guid}")]
    [HasPermission("product.update")]
    public async Task<ActionResult<BrandDto>> Update(Guid id, BrandUpsertDto dto)
    {
        var brand = await _context.Brands.FindAsync(id);
        if (brand is null || brand.IsDeleted)
            return NotFound();

        brand.Name = dto.Name.Trim();
        brand.Slug = string.IsNullOrWhiteSpace(dto.Slug) ? SlugHelper.Create(dto.Name) : SlugHelper.Create(dto.Slug);
        brand.Logo = dto.Logo;
        brand.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(ToDto(brand));
    }

    [HttpDelete("{id:guid}")]
    [HasPermission("product.delete")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var brand = await _context.Brands.FindAsync(id);
        if (brand is null || brand.IsDeleted)
            return NotFound();

        brand.IsDeleted = true;
        brand.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private static BrandDto ToDto(Brand brand)
    {
        return new BrandDto { Id = brand.Id, Name = brand.Name, Slug = brand.Slug, Logo = brand.Logo };
    }
}
