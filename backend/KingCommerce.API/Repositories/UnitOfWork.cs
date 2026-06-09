using Microsoft.EntityFrameworkCore.Storage;
using KingCommerce.API.Data;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Repositories;

public class UnitOfWork : IUnitOfWork
{
    private readonly ApplicationDbContext _context;
    private IDbContextTransaction? _transaction;

    private IProductRepository? _productRepository;
    private IOrderRepository? _orderRepository;
    private ICartRepository? _cartRepository;
    private IWishlistRepository? _wishlistRepository;
    private IUserAddressRepository? _userAddressRepository;
    private IVoucherRepository? _voucherRepository;
    private IInventoryTransactionRepository? _inventoryTransactionRepository;
    private IAuditLogRepository? _auditLogRepository;

    public UnitOfWork(ApplicationDbContext context)
    {
        _context = context;
    }

    public IProductRepository Products =>
        _productRepository ??= new ProductRepository(_context);

    public IOrderRepository Orders =>
        _orderRepository ??= new OrderRepository(_context);

    public ICartRepository Carts =>
        _cartRepository ??= new CartRepository(_context);

    public IWishlistRepository Wishlists =>
        _wishlistRepository ??= new WishlistRepository(_context);

    public IUserAddressRepository UserAddresses =>
        _userAddressRepository ??= new UserAddressRepository(_context);

    public IVoucherRepository Vouchers =>
        _voucherRepository ??= new VoucherRepository(_context);

    public IInventoryTransactionRepository InventoryTransactions =>
        _inventoryTransactionRepository ??= new InventoryTransactionRepository(_context);

    public IAuditLogRepository AuditLogs =>
        _auditLogRepository ??= new AuditLogRepository(_context);

    public async Task<int> CommitAsync()
    {
        return await _context.SaveChangesAsync();
    }

    public async Task RollbackAsync()
    {
        try
        {
            await _context.Database.RollbackTransactionAsync();
        }
        catch (InvalidOperationException)
        {
            // No active transaction
        }
    }

    public async Task<T> ExecuteTransactionAsync<T>(Func<Task<T>> operation)
    {
        _transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var result = await operation();
            await _transaction.CommitAsync();
            return result;
        }
        catch
        {
            await _transaction.RollbackAsync();
            throw;
        }
        finally
        {
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_transaction != null)
        {
            await _transaction.DisposeAsync();
            _transaction = null;
        }

        await _context.DisposeAsync();
    }
}
