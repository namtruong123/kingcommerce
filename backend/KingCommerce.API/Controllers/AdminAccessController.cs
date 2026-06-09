using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Admin;
using KingCommerce.API.Entities;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.Auth.JWT;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/access")]
public class AdminAccessController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;

    public AdminAccessController(ApplicationDbContext context, IPasswordHasher passwordHasher)
    {
        _context = context;
        _passwordHasher = passwordHasher;
    }

    [HttpGet("permissions")]
    [HasPermission("permission.manage")]
    public async Task<IActionResult> GetPermissions()
    {
        var permissions = await _context.Permissions
            .OrderBy(x => x.Name)
            .Select(x => new { x.Id, x.Name })
            .ToListAsync();

        return Ok(permissions);
    }

    [HttpGet("roles")]
    [HasPermission("role.manage")]
    public async Task<IActionResult> GetRoles()
    {
        await EnsureBusinessRolesAsync();

        var roles = await _context.Roles
            .Include(x => x.RolePermissions)
            .ThenInclude(x => x.Permission)
            .OrderBy(x => x.Name)
            .Select(x => new
            {
                x.Id,
                x.Name,
                Permissions = x.RolePermissions.Select(rp => new
                {
                    rp.Permission.Id,
                    rp.Permission.Name
                }).OrderBy(p => p.Name).ToList()
            })
            .ToListAsync();

        return Ok(roles);
    }

    [HttpPost("roles")]
    [HasPermission("role.manage")]
    public async Task<IActionResult> CreateRole(AdminRoleUpsertDto dto)
    {
        var name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            return BadRequest("Role name is required.");

        if (await _context.Roles.IgnoreQueryFilters().AnyAsync(x => x.Name.ToLower() == name.ToLower()))
            return Conflict("Role already exists.");

        var role = new Role { Name = name };
        _context.Roles.Add(role);

        foreach (var permissionId in dto.PermissionIds.Distinct())
        {
            _context.RolePermissions.Add(new RolePermission
            {
                Role = role,
                PermissionId = permissionId
            });
        }

        await _context.SaveChangesAsync();
        return Ok(new { role.Id, role.Name });
    }

    [HttpPut("roles/{roleId:guid}")]
    [HasPermission("role.manage")]
    public async Task<IActionResult> UpdateRole(Guid roleId, AdminRoleUpsertDto dto)
    {
        var role = await _context.Roles
            .IgnoreQueryFilters()
            .Include(x => x.RolePermissions)
            .FirstOrDefaultAsync(x => x.Id == roleId);

        if (role is null)
            return NotFound();

        var name = dto.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
            return BadRequest("Role name is required.");

        if (await _context.Roles.IgnoreQueryFilters().AnyAsync(x => x.Id != roleId && x.Name.ToLower() == name.ToLower()))
            return Conflict("Role already exists.");

        role.Name = name;
        role.IsDeleted = false;
        role.UpdatedAt = DateTime.UtcNow;

        _context.RolePermissions.RemoveRange(role.RolePermissions);
        foreach (var permissionId in dto.PermissionIds.Distinct())
        {
            _context.RolePermissions.Add(new RolePermission
            {
                RoleId = roleId,
                PermissionId = permissionId
            });
        }

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("roles/{roleId:guid}")]
    [HasPermission("role.manage")]
    public async Task<IActionResult> DeleteRole(Guid roleId)
    {
        var role = await _context.Roles
            .Include(x => x.Users)
            .FirstOrDefaultAsync(x => x.Id == roleId);

        if (role is null)
            return NotFound();

        if (role.Users.Any())
            return BadRequest("Role is being used by users.");

        role.IsDeleted = true;
        role.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPut("roles/{roleId:guid}/permissions")]
    [HasPermission("role.manage")]
    public async Task<IActionResult> UpdateRolePermissions(Guid roleId, RolePermissionUpdateDto dto)
    {
        var role = await _context.Roles
            .Include(x => x.RolePermissions)
            .FirstOrDefaultAsync(x => x.Id == roleId);

        if (role is null)
            return NotFound();

        _context.RolePermissions.RemoveRange(role.RolePermissions);

        foreach (var permissionId in dto.PermissionIds.Distinct())
        {
            _context.RolePermissions.Add(new RolePermission
            {
                RoleId = roleId,
                PermissionId = permissionId
            });
        }

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("users")]
    [HasPermission("user.manage")]
    public async Task<ActionResult<List<AdminStaffUserDto>>> GetUsers()
    {
        await EnsureBusinessRolesAsync();

        var users = await _context.Users
            .IgnoreQueryFilters()
            .Include(x => x.Role)
            .ThenInclude(x => x.RolePermissions)
            .ThenInclude(x => x.Permission)
            .OrderBy(x => x.FullName)
            .ToListAsync();

        return Ok(users.Select(ToStaffUserDto).ToList());
    }

    [HttpPost("users")]
    [HasPermission("user.manage")]
    public async Task<ActionResult<AdminStaffUserDto>> CreateUser(AdminStaffUserUpsertDto dto)
    {
        var fullName = dto.FullName.Trim();
        var email = dto.Email.Trim().ToLowerInvariant();
        var phone = dto.PhoneNumber.Trim();
        var password = dto.Password?.Trim() ?? string.Empty;

        if (string.IsNullOrWhiteSpace(fullName) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            return BadRequest("Full name, email and password are required.");

        if (password.Length < 8)
            return BadRequest("Password must be at least 8 characters.");

        if (await _context.Users.IgnoreQueryFilters().AnyAsync(x => x.Email.ToLower() == email))
            return Conflict("Email already exists.");

        var role = await _context.Roles.FirstOrDefaultAsync(x => x.Id == dto.RoleId);
        if (role is null)
            return BadRequest("Role not found.");

        var user = new User
        {
            FullName = fullName,
            Email = email,
            PhoneNumber = phone,
            PasswordHash = _passwordHasher.HashPassword(password),
            RoleId = role.Id,
            IsActive = dto.IsActive
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var created = await _context.Users
            .Include(x => x.Role)
            .ThenInclude(x => x.RolePermissions)
            .ThenInclude(x => x.Permission)
            .FirstAsync(x => x.Id == user.Id);

        return CreatedAtAction(nameof(GetUsers), new { id = user.Id }, ToStaffUserDto(created));
    }

    [HttpPut("users/{id:guid}")]
    [HasPermission("user.manage")]
    public async Task<ActionResult<AdminStaffUserDto>> UpdateUser(Guid id, AdminStaffUserUpsertDto dto)
    {
        var user = await _context.Users.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == id);
        if (user is null)
            return NotFound();

        var fullName = dto.FullName.Trim();
        var email = dto.Email.Trim().ToLowerInvariant();

        if (string.IsNullOrWhiteSpace(fullName) || string.IsNullOrWhiteSpace(email))
            return BadRequest("Full name and email are required.");

        if (await _context.Users.IgnoreQueryFilters().AnyAsync(x => x.Id != id && x.Email.ToLower() == email))
            return Conflict("Email already exists.");

        var role = await _context.Roles.FirstOrDefaultAsync(x => x.Id == dto.RoleId);
        if (role is null)
            return BadRequest("Role not found.");

        user.FullName = fullName;
        user.Email = email;
        user.PhoneNumber = dto.PhoneNumber.Trim();
        user.RoleId = role.Id;
        user.IsActive = dto.IsActive;
        user.IsDeleted = false;
        user.UpdatedAt = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(dto.Password))
        {
            if (dto.Password.Trim().Length < 8)
                return BadRequest("Password must be at least 8 characters.");
            user.PasswordHash = _passwordHasher.HashPassword(dto.Password.Trim());
        }

        await _context.SaveChangesAsync();

        var updated = await _context.Users
            .Include(x => x.Role)
            .ThenInclude(x => x.RolePermissions)
            .ThenInclude(x => x.Permission)
            .FirstAsync(x => x.Id == user.Id);

        return Ok(ToStaffUserDto(updated));
    }

    [HttpPatch("users/{id:guid}/status")]
    [HasPermission("user.manage")]
    public async Task<IActionResult> UpdateUserStatus(Guid id, [FromBody] bool isActive)
    {
        var user = await _context.Users.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == id);
        if (user is null)
            return NotFound();

        user.IsActive = isActive;
        user.IsDeleted = false;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("users/{id:guid}/password")]
    [HasPermission("user.manage")]
    public async Task<IActionResult> ResetUserPassword(Guid id, AdminStaffPasswordDto dto)
    {
        var password = dto.Password.Trim();
        if (password.Length < 8)
            return BadRequest("Password must be at least 8 characters.");

        var user = await _context.Users.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == id);
        if (user is null)
            return NotFound();

        user.PasswordHash = _passwordHasher.HashPassword(password);
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    private async Task EnsureBusinessRolesAsync()
    {
        var roleNames = new[] { "SuperAdmin", "Admin", "Director", "Manager", "Marketing", "Sales", "Sale", "Accountant", "Warehouse", "Kho", "Content", "Viewer", "Customer" };
        var existingRoles = await _context.Roles.IgnoreQueryFilters().ToDictionaryAsync(x => x.Name);

        foreach (var roleName in roleNames)
        {
            if (existingRoles.TryGetValue(roleName, out var role))
            {
                if (role.IsDeleted)
                {
                    role.IsDeleted = false;
                    role.UpdatedAt = DateTime.UtcNow;
                }
                continue;
            }

            _context.Roles.Add(new Role { Name = roleName });
        }

        await _context.SaveChangesAsync();
    }

    private static AdminStaffUserDto ToStaffUserDto(User user)
    {
        return new AdminStaffUserDto
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            PhoneNumber = user.PhoneNumber,
            IsActive = user.IsActive && !user.IsDeleted,
            RoleId = user.RoleId,
            RoleName = user.Role?.Name ?? string.Empty,
            Permissions = user.Role?.RolePermissions.Select(x => x.Permission.Name).OrderBy(x => x).ToList() ?? new List<string>(),
            CreatedAt = user.CreatedAt,
            UpdatedAt = user.UpdatedAt
        };
    }
}
