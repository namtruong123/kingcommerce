using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;

namespace KingCommerce.API.Interfaces;

public interface IProductRepository
{
    Task<List<Product>> GetAllAsync();

    Task<Product?> GetByIdAsync(Guid id);

    Task<Product?> GetBySlugAsync(string slug);

    Task<Product> CreateAsync(Product product);

    Task<Product> UpdateAsync(Product product);

    Task<PagedResult<Product>> SearchAsync(ProductQueryParams query);

    Task<List<Product>> GetFeaturedAsync(int limit);
}
