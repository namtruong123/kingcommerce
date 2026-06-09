using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class CartRepository : ICartRepository
{
    private readonly ApplicationDbContext _context;

    public CartRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Cart?> GetCartWithItemsAsync(Guid userId)
    {
        return await _context.Carts
            .Include(c => c.Items)
            .ThenInclude(ci => ci.Product)
            .Include(c => c.Items)
            .ThenInclude(ci => ci.ProductVariant)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId && !x.IsDeleted);
    }

    public async Task<Cart?> GetOrCreateCartAsync(Guid userId)
    {
        var cart = await _context.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(x => x.UserId == userId && !x.IsDeleted);

        if (cart == null)
        {
            cart = new Cart { UserId = userId };
            await _context.Carts.AddAsync(cart);
            await SaveAsync();
        }

        return cart;
    }

    public async Task<Cart> CreateAsync(Cart cart)
    {
        await _context.Carts.AddAsync(cart);
        await SaveAsync();
        return cart;
    }

    public async Task<Cart> UpdateAsync(Cart cart)
    {
        _context.Carts.Update(cart);
        await SaveAsync();
        return cart;
    }

    public async Task<bool> ClearCartAsync(Guid userId)
    {
        var cart = await _context.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (cart == null)
            return false;

        _context.CartItems.RemoveRange(cart.Items);
        await SaveAsync();
        return true;
    }

    public async Task SaveAsync()
    {
        await _context.SaveChangesAsync();
    }
}
