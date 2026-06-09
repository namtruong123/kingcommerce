using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Admin;
using KingCommerce.API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/homepage-sections")]
public class AdminHomepageSectionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminHomepageSectionsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<List<HomepageSection>>> GetAll()
    {
        return await _context.HomepageSections
            .Where(x => !x.IsDeleted)
            .OrderBy(x => x.SortOrder)
            .ToListAsync();
    }

    [HttpPost]
    public async Task<ActionResult<HomepageSection>> Create(HomepageSectionUpsertDto dto)
    {
        var section = new HomepageSection
        {
            Key = dto.Key,
            Title = dto.Title,
            PayloadJson = dto.PayloadJson,
            SortOrder = dto.SortOrder,
            IsActive = dto.IsActive
        };

        _context.HomepageSections.Add(section);
        await _context.SaveChangesAsync();
        return Ok(section);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<HomepageSection>> Update(Guid id, HomepageSectionUpsertDto dto)
    {
        var section = await _context.HomepageSections.FindAsync(id);
        if (section is null || section.IsDeleted)
            return NotFound();

        section.Key = dto.Key;
        section.Title = dto.Title;
        section.PayloadJson = dto.PayloadJson;
        section.SortOrder = dto.SortOrder;
        section.IsActive = dto.IsActive;
        section.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return Ok(section);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var section = await _context.HomepageSections.FindAsync(id);
        if (section is null || section.IsDeleted)
            return NotFound();

        section.IsDeleted = true;
        section.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
