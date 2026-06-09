using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class OrderRepository : IOrderRepository
{
    private readonly ApplicationDbContext _context;

    public OrderRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Order?> GetByIdAsync(Guid id)
    {
        return await _context.Orders
            .Include(o => o.Items)
            .ThenInclude(oi => oi.Product)
            .Include(o => o.Items)
            .ThenInclude(oi => oi.ProductVariant)
            .Include(o => o.Address)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
    }

    public async Task<Order?> GetByIdForUpdateAsync(Guid id)
    {
        return await _context.Orders
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
    }

    public async Task<Order?> GetByOrderCodeAsync(string orderCode)
    {
        return await _context.Orders
            .Include(o => o.Items)
            .Include(o => o.Address)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.OrderCode == orderCode && !x.IsDeleted);
    }

    public async Task<List<Order>> GetByUserIdAsync(Guid userId)
    {
        return await _context.Orders
            .Include(o => o.Items)
            .Include(o => o.Address)
            .AsNoTracking()
            .Where(x => x.UserId == userId && !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();
    }

    public async Task<Order> CreateAsync(Order order)
    {
        await _context.Orders.AddAsync(order);
        await SaveAsync();
        return order;
    }

    public async Task<Order> UpdateAsync(Order order)
    {
        _context.Orders.Update(order);
        await SaveAsync();
        return order;
    }

    public async Task<PagedResult<Order>> SearchAsync(OrderQueryParams query)
    {
        query.Validate();

        var baseQuery = _context.Orders
            .Include(o => o.Items)
            .Include(o => o.Address)
            .AsNoTracking()
            .Where(x => !x.IsDeleted);

        // Apply filters
        if (!string.IsNullOrWhiteSpace(query.OrderCode))
        {
            baseQuery = baseQuery.Where(x => x.OrderCode.Contains(query.OrderCode));
        }

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (Enum.TryParse<OrderStatus>(query.Status, true, out var status))
            {
                baseQuery = baseQuery.Where(x => x.Status == status);
            }
        }

        if (!string.IsNullOrWhiteSpace(query.PaymentStatus))
        {
            if (Enum.TryParse<PaymentStatus>(query.PaymentStatus, true, out var paymentStatus))
            {
                baseQuery = baseQuery.Where(x => x.PaymentStatus == paymentStatus);
            }
        }

        if (query.FromDate.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.CreatedAt >= query.FromDate);
        }

        if (query.ToDate.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.CreatedAt <= query.ToDate.Value.AddDays(1));
        }

        if (query.MinAmount.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.TotalAmount >= query.MinAmount);
        }

        if (query.MaxAmount.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.TotalAmount <= query.MaxAmount);
        }

        var totalItems = await baseQuery.CountAsync();

        // Apply sorting
        baseQuery = query.SortBy switch
        {
            "oldest" => baseQuery.OrderBy(x => x.CreatedAt),
            "amount_asc" => baseQuery.OrderBy(x => x.TotalAmount),
            "amount_desc" => baseQuery.OrderByDescending(x => x.TotalAmount),
            _ => baseQuery.OrderByDescending(x => x.CreatedAt) // newest
        };

        var items = await baseQuery
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return PagedResult<Order>.Create(items, totalItems, query.Page, query.PageSize);
    }

    public async Task<PagedResult<Order>> SearchByUserIdAsync(Guid userId, OrderQueryParams query)
    {
        query.Validate();

        var baseQuery = _context.Orders
            .Include(o => o.Items)
            .Include(o => o.Address)
            .AsNoTracking()
            .Where(x => x.UserId == userId && !x.IsDeleted);

        // Apply filters (same as SearchAsync but for user-specific orders)
        if (!string.IsNullOrWhiteSpace(query.OrderCode))
        {
            baseQuery = baseQuery.Where(x => x.OrderCode.Contains(query.OrderCode));
        }

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            if (Enum.TryParse<OrderStatus>(query.Status, true, out var status))
            {
                baseQuery = baseQuery.Where(x => x.Status == status);
            }
        }

        if (!string.IsNullOrWhiteSpace(query.PaymentStatus))
        {
            if (Enum.TryParse<PaymentStatus>(query.PaymentStatus, true, out var paymentStatus))
            {
                baseQuery = baseQuery.Where(x => x.PaymentStatus == paymentStatus);
            }
        }

        if (query.FromDate.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.CreatedAt >= query.FromDate);
        }

        if (query.ToDate.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.CreatedAt <= query.ToDate.Value.AddDays(1));
        }

        if (query.MinAmount.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.TotalAmount >= query.MinAmount);
        }

        if (query.MaxAmount.HasValue)
        {
            baseQuery = baseQuery.Where(x => x.TotalAmount <= query.MaxAmount);
        }

        var totalItems = await baseQuery.CountAsync();

        // Apply sorting
        baseQuery = query.SortBy switch
        {
            "oldest" => baseQuery.OrderBy(x => x.CreatedAt),
            "amount_asc" => baseQuery.OrderBy(x => x.TotalAmount),
            "amount_desc" => baseQuery.OrderByDescending(x => x.TotalAmount),
            _ => baseQuery.OrderByDescending(x => x.CreatedAt) // newest
        };

        var items = await baseQuery
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return PagedResult<Order>.Create(items, totalItems, query.Page, query.PageSize);
    }

    public async Task SaveAsync()
    {
        await _context.SaveChangesAsync();
    }
}
