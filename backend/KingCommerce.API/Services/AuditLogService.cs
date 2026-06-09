using System.Text.Json;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Services;

public class AuditLogService
{
    private readonly IAuditLogRepository _auditLogRepository;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public AuditLogService(
        IAuditLogRepository auditLogRepository,
        IHttpContextAccessor httpContextAccessor)
    {
        _auditLogRepository = auditLogRepository;
        _httpContextAccessor = httpContextAccessor;
    }

    public async Task LogActionAsync(
        Guid userId,
        string action,
        string entityName,
        string entityId,
        object? oldValues = null,
        object? newValues = null,
        string? changedColumns = null)
    {
        var context = _httpContextAccessor.HttpContext;
        var ipAddress = context?.Connection.RemoteIpAddress?.ToString() ?? "Unknown";
        var userAgent = context?.Request.Headers["User-Agent"].ToString() ?? "Unknown";

        // Extract or generate tracing IDs for distributed tracing
        var traceId = context?.Request.Headers.ContainsKey("X-Trace-Id") == true
            ? context.Request.Headers["X-Trace-Id"].ToString()
            : context?.TraceIdentifier ?? Guid.NewGuid().ToString();

        var correlationId = context?.Request.Headers.ContainsKey("X-Correlation-Id") == true
            ? context.Request.Headers["X-Correlation-Id"].ToString()
            : Guid.NewGuid().ToString();

        var auditLog = new AuditLog
        {
            UserId = userId,
            Action = action,
            EntityName = entityName,
            EntityId = entityId,
            OldValues = oldValues != null ? JsonSerializer.Serialize(oldValues) : string.Empty,
            NewValues = newValues != null ? JsonSerializer.Serialize(newValues) : string.Empty,
            ChangedColumns = changedColumns ?? string.Empty,
            IpAddress = ipAddress,
            UserAgent = userAgent,
            TraceId = traceId,
            CorrelationId = correlationId
        };

        await _auditLogRepository.CreateAsync(auditLog);
    }

    public async Task<PagedResult<AuditLog>> GetUserAuditLogsAsync(
        Guid userId,
        int page = 1,
        int pageSize = 20)
    {
        return await _auditLogRepository.GetByUserIdAsync(userId, page, pageSize);
    }

    public async Task<PagedResult<AuditLog>> GetEntityAuditLogsAsync(
        string entityName,
        int page = 1,
        int pageSize = 20)
    {
        return await _auditLogRepository.GetByEntityAsync(entityName, page, pageSize);
    }

    public async Task<List<AuditLog>> GetRecentAuditLogsAsync(int count = 50)
    {
        return await _auditLogRepository.GetRecentAsync(count);
    }
}
