using KingCommerce.API.Entities;

namespace KingCommerce.API.Interfaces;

public interface IUserAddressRepository
{
    Task<UserAddress?> GetByIdAsync(Guid id);

    Task<List<UserAddress>> GetByUserIdAsync(Guid userId);

    Task<UserAddress?> GetDefaultAddressAsync(Guid userId);

    Task<UserAddress> CreateAsync(UserAddress address);

    Task<UserAddress> UpdateAsync(UserAddress address);

    Task DeleteAsync(Guid id);

    Task SaveAsync();
}
