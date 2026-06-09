using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class InventoryTransactionRepository : IInventoryTransactionRepository
{
    private readonly ApplicationDbContext _context;

    public InventoryTransactionRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<InventoryTransaction>> GetByProductIdAsync(Guid productId)
    {
        return await _context.InventoryTransactions
            .AsNoTracking()
            .Where(x => x.ProductId == productId && !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();
    }

    public async Task<InventoryTransaction> CreateAsync(InventoryTransaction transaction)
    {
        await _context.InventoryTransactions.AddAsync(transaction);
        await SaveAsync();
        return transaction;
    }

    public async Task SaveAsync()
    {
        await _context.SaveChangesAsync();
    }
}
