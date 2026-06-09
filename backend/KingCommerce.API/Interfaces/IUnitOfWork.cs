namespace KingCommerce.API.Interfaces;

public interface IUnitOfWork : IAsyncDisposable
{
    IProductRepository Products { get; }
    IOrderRepository Orders { get; }
    ICartRepository Carts { get; }
    IWishlistRepository Wishlists { get; }
    IUserAddressRepository UserAddresses { get; }
    IVoucherRepository Vouchers { get; }
    IInventoryTransactionRepository InventoryTransactions { get; }
    IAuditLogRepository AuditLogs { get; }

    Task<int> CommitAsync();
    Task RollbackAsync();
    Task<T> ExecuteTransactionAsync<T>(Func<Task<T>> operation);
}
