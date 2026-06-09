using KingCommerce.API.DTOs.Product;
using KingCommerce.API.Helpers;

namespace KingCommerce.API.Interfaces;

public interface IProductService
{
    Task<List<ProductResponseDto>> GetAllAsync();

    Task<ProductResponseDto?> GetByIdAsync(Guid id);

    Task<ProductResponseDto> CreateAsync(CreateProductDto dto);

    Task<PagedResult<ProductResponseDto>> SearchAsync(ProductQueryParams query);

    Task<List<ProductResponseDto>> GetFeaturedAsync(int limit);

    Task<ProductResponseDto?> GetBySlugAsync(string slug);

    Task<HomepageProductsDto> GetHomepageAsync();
}
