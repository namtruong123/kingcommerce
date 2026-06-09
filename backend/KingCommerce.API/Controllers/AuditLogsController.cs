using Microsoft.AspNetCore.Authorization;
using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;
using KingCommerce.API.Helpers;
using KingCommerce.API.Services;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/v{version:apiVersion}/audit-logs")]
[ApiVersion("1.0")]
[Authorize]
public class AuditLogsController : ControllerBase
{
    private readonly AuditLogService _auditLogService;

    public AuditLogsController(AuditLogService auditLogService)
    {
        _auditLogService = auditLogService;
    }
    /// Get audit logs for current user
    /// </summary>
    [HttpGet("my-activity")]
    public async Task<IActionResult> GetMyAuditLogs([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var userId = new Guid(User.FindFirst("userId")?.Value ?? "");

        var result = await _auditLogService.GetUserAuditLogsAsync(userId, page, pageSize);

        var pagedResponse = new PagedResult<object>
        {
            Items = result.Items
                .Select(x => new
                {
                    x.Id,
                    x.Action,
                    x.EntityName,
                    x.EntityId,
                    x.OldValues,
                    x.NewValues,
                    x.CreatedAt
                })
                .Cast<object>()
                .ToList(),
            Page = result.Page,
            PageSize = result.PageSize,
            TotalItems = result.TotalItems
        };

        return Ok(
            ApiResponse<PagedResult<object>>.Ok(
                pagedResponse,
                "User activity retrieved successfully"
            )
        );
    }

    /// <summary>
    /// Get audit logs for specific entity (Admin only)
    /// </summary>
    [HttpGet("entity/{entityName}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetEntityAuditLogs(string entityName, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var result = await _auditLogService.GetEntityAuditLogsAsync(entityName, page, pageSize);

        var pagedResponse = new PagedResult<object>
        {
            Items = result.Items
                .Select(x => new
                {
                    x.Id,
                    x.UserId,
                    x.Action,
                    x.EntityName,
                    x.EntityId,
                    x.OldValues,
                    x.NewValues,
                    x.IpAddress,
                    x.CreatedAt
                })
                .Cast<object>()
                .ToList(),
            Page = result.Page,
            PageSize = result.PageSize,
            TotalItems = result.TotalItems
        };

        return Ok(
            ApiResponse<PagedResult<object>>.Ok(
                pagedResponse,
                $"Audit logs for {entityName} retrieved successfully"
            )
        );
    }

    /// <summary>
    /// Get recent audit logs (Admin only)
    /// </summary>
    [HttpGet("recent")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetRecentAuditLogs([FromQuery] int count = 50)
    {
        var result = await _auditLogService.GetRecentAuditLogsAsync(count);

        return Ok(
            ApiResponse<object>.Ok(
                new
                {
                    Logs = result.Select(x => new
                    {
                        x.Id,
                        x.UserId,
                        x.Action,
                        x.EntityName,
                        x.EntityId,
                        x.IpAddress,
                        x.CreatedAt
                    }).ToList(),
                    Count = result.Count
                },
                "Recent audit logs retrieved successfully"
            )
        );
    }
}
