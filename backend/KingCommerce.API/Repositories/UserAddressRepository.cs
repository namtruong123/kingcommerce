using Microsoft.EntityFrameworkCore;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class UserAddressRepository : IUserAddressRepository
{
    private readonly ApplicationDbContext _context;

    public UserAddressRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<UserAddress?> GetByIdAsync(Guid id)
    {
        return await _context.UserAddresses
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id && !x.IsDeleted);
    }

    public async Task<List<UserAddress>> GetByUserIdAsync(Guid userId)
    {
        return await _context.UserAddresses
            .AsNoTracking()
            .Where(x => x.UserId == userId && !x.IsDeleted)
            .ToListAsync();
    }

    public async Task<UserAddress?> GetDefaultAddressAsync(Guid userId)
    {
        return await _context.UserAddresses
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId && x.IsDefault && !x.IsDeleted);
    }

    public async Task<UserAddress> CreateAsync(UserAddress address)
    {
        await _context.UserAddresses.AddAsync(address);
        await SaveAsync();
        return address;
    }

    public async Task<UserAddress> UpdateAsync(UserAddress address)
    {
        _context.UserAddresses.Update(address);
        await SaveAsync();
        return address;
    }

    public async Task DeleteAsync(Guid id)
    {
        var address = await _context.UserAddresses.FirstOrDefaultAsync(x => x.Id == id);
        if (address != null)
        {
            address.IsDeleted = true;
            _context.UserAddresses.Update(address);
            await SaveAsync();
        }
    }

    public async Task SaveAsync()
    {
        await _context.SaveChangesAsync();
    }
}
