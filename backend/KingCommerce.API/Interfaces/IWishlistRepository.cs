using KingCommerce.API.Entities;

namespace KingCommerce.API.Interfaces;

public interface IWishlistRepository
{
    Task<List<Wishlist>> GetByUserIdAsync(Guid userId);

    Task<Wishlist?> GetByProductIdAsync(Guid userId, Guid productId);

    Task<Wishlist> CreateAsync(Wishlist wishlist);

    Task DeleteAsync(Guid id);

    Task SaveAsync();
}
