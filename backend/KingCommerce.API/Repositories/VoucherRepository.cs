using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class VoucherRepository : IVoucherRepository
{
    private readonly ApplicationDbContext _context;

    public VoucherRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Voucher?> GetByIdAsync(Guid id)
    {
        return await _context.Vouchers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
    }

    public async Task<Voucher?> GetByCodeAsync(string code)
    {
        return await _context.Vouchers
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Code == code && !x.IsDeleted);
    }

    public async Task<List<Voucher>> GetActiveVouchersAsync()
    {
        var now = DateTime.UtcNow;
        return await _context.Vouchers
            .AsNoTracking()
            .Where(x =>
                x.IsActive &&
                x.StartDate <= now &&
                x.EndDate >= now &&
                (x.UsageLimit <= 0 || x.UsedCount < x.UsageLimit) &&
                !x.IsDeleted)
            .ToListAsync();
    }

    public async Task<List<Voucher>> GetAllAsync()
    {
        return await _context.Vouchers
            .AsNoTracking()
            .Where(x => !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();
    }

    public async Task<Voucher> CreateAsync(Voucher voucher)
    {
        await _context.Vouchers.AddAsync(voucher);
        await SaveAsync();
        return voucher;
    }

    public async Task<Voucher> UpdateAsync(Voucher voucher)
    {
        _context.Vouchers.Update(voucher);
        await SaveAsync();
        return voucher;
    }

    public async Task SaveAsync()
    {
        await _context.SaveChangesAsync();
    }
}
