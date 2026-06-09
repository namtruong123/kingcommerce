using System.Security.Claims;
using KingCommerce.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Auth.Authorization;

public sealed class PermissionAuthorizationHandler : AuthorizationHandler<PermissionRequirement>
{
    private readonly ApplicationDbContext _context;

    public PermissionAuthorizationHandler(ApplicationDbContext context)
    {
        _context = context;
    }

    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        PermissionRequirement requirement)
    {
        var userIdValue = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdValue, out var userId))
            return;

        var user = await _context.Users
            .AsNoTracking()
            .Include(x => x.Role)
                .ThenInclude(x => x.RolePermissions)
                    .ThenInclude(x => x.Permission)
            .FirstOrDefaultAsync(x => x.Id == userId && !x.IsDeleted && x.IsActive);

        if (user is null || user.Role is null)
            return;

        if (IsFullAccessRole(user.Role.Name))
        {
            context.Succeed(requirement);
            return;
        }

        var hasPermission = user.Role.RolePermissions.Any(x =>
            !x.Permission.IsDeleted &&
            string.Equals(x.Permission.Name, requirement.Permission, StringComparison.OrdinalIgnoreCase));

        if (hasPermission)
            context.Succeed(requirement);
    }

    private static bool IsFullAccessRole(string roleName)
    {
        return roleName.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase)
            || roleName.Equals("Admin", StringComparison.OrdinalIgnoreCase)
            || roleName.Equals("admin", StringComparison.OrdinalIgnoreCase);
    }
}
