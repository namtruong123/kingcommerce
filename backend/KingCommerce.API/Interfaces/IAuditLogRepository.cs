using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;

namespace KingCommerce.API.Interfaces;

public interface IAuditLogRepository
{
    Task<AuditLog> CreateAsync(AuditLog auditLog);

    Task<PagedResult<AuditLog>> GetByUserIdAsync(Guid userId, int page = 1, int pageSize = 20);

    Task<PagedResult<AuditLog>> GetByEntityAsync(string entityName, int page = 1, int pageSize = 20);

    Task<List<AuditLog>> GetRecentAsync(int count = 50);

    Task SaveAsync();
}
