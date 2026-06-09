using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;

namespace KingCommerce.API.Interfaces;

public interface IOrderRepository
{
    Task<Order?> GetByIdAsync(Guid id);

    Task<Order?> GetByIdForUpdateAsync(Guid id);

    Task<Order?> GetByOrderCodeAsync(string orderCode);

    Task<List<Order>> GetByUserIdAsync(Guid userId);

    Task<Order> CreateAsync(Order order);

    Task<Order> UpdateAsync(Order order);

    Task<PagedResult<Order>> SearchAsync(OrderQueryParams query);

    Task<PagedResult<Order>> SearchByUserIdAsync(Guid userId, OrderQueryParams query);

    Task SaveAsync();
}
