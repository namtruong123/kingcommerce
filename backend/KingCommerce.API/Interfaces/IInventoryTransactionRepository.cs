using KingCommerce.API.Entities;

namespace KingCommerce.API.Interfaces;

public interface IInventoryTransactionRepository
{
    Task<List<InventoryTransaction>> GetByProductIdAsync(Guid productId);

    Task<InventoryTransaction> CreateAsync(InventoryTransaction transaction);

    Task SaveAsync();
}
