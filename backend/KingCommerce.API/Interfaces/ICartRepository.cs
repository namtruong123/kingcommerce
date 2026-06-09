using KingCommerce.API.Entities;

namespace KingCommerce.API.Interfaces;

public interface ICartRepository
{
    Task<Cart?> GetCartWithItemsAsync(Guid userId);

    Task<Cart?> GetOrCreateCartAsync(Guid userId);

    Task<Cart> CreateAsync(Cart cart);

    Task<Cart> UpdateAsync(Cart cart);

    Task<bool> ClearCartAsync(Guid userId);

    Task SaveAsync();
}
