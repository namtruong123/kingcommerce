using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class AuditLogRepository : IAuditLogRepository
{
    private readonly ApplicationDbContext _context;

    public AuditLogRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<AuditLog> CreateAsync(AuditLog auditLog)
    {
        await _context.AuditLogs.AddAsync(auditLog);
        await SaveAsync();
        return auditLog;
    }

    public async Task<PagedResult<AuditLog>> GetByUserIdAsync(
        Guid userId,
        int page = 1,
        int pageSize = 20)
    {
        var query = _context.AuditLogs
            .Where(x => x.UserId == userId && !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt);

        var totalItems = await query.CountAsync();

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .AsNoTracking()
            .ToListAsync();

        return PagedResult<AuditLog>.Create(items, totalItems, page, pageSize);
    }

    public async Task<PagedResult<AuditLog>> GetByEntityAsync(
        string entityName,
        int page = 1,
        int pageSize = 20)
    {
        var query = _context.AuditLogs
            .Where(x => x.EntityName == entityName && !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt);

        var totalItems = await query.CountAsync();

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .AsNoTracking()
            .ToListAsync();

        return PagedResult<AuditLog>.Create(items, totalItems, page, pageSize);
    }

    public async Task<List<AuditLog>> GetRecentAsync(int count = 50)
    {
        return await _context.AuditLogs
            .Where(x => !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt)
            .Take(count)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task SaveAsync()
    {
        await _context.SaveChangesAsync();
    }
}
