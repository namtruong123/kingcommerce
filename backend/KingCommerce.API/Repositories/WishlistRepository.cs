using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class WishlistRepository : IWishlistRepository
{
    private readonly ApplicationDbContext _context;

    public WishlistRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<Wishlist>> GetByUserIdAsync(Guid userId)
    {
        return await _context.Wishlists
            .Include(w => w.Product)
            .AsNoTracking()
            .Where(x => x.UserId == userId && !x.IsDeleted)
            .ToListAsync();
    }

    public async Task<Wishlist?> GetByProductIdAsync(Guid userId, Guid productId)
    {
        return await _context.Wishlists
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.UserId == userId && x.ProductId == productId && !x.IsDeleted);
    }

    public async Task<Wishlist> CreateAsync(Wishlist wishlist)
    {
        await _context.Wishlists.AddAsync(wishlist);
        await SaveAsync();
        return wishlist;
    }

    public async Task DeleteAsync(Guid id)
    {
        var wishlist = await _context.Wishlists.FirstOrDefaultAsync(x => x.Id == id);
        if (wishlist != null)
        {
            wishlist.IsDeleted = true;
            _context.Wishlists.Update(wishlist);
            await SaveAsync();
        }
    }

    public async Task SaveAsync()
    {
        await _context.SaveChangesAsync();
    }
}
