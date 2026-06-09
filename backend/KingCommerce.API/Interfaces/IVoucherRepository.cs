using KingCommerce.API.Entities;

namespace KingCommerce.API.Interfaces;

public interface IVoucherRepository
{
    Task<Voucher?> GetByIdAsync(Guid id);

    Task<Voucher?> GetByCodeAsync(string code);

    Task<List<Voucher>> GetActiveVouchersAsync();

    Task<List<Voucher>> GetAllAsync();

    Task<Voucher> CreateAsync(Voucher voucher);

    Task<Voucher> UpdateAsync(Voucher voucher);

    Task SaveAsync();
}
