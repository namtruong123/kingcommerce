using KingCommerce.API.DTOs.Wishlist;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Services;

public class WishlistService
{
    private readonly IWishlistRepository _wishlistRepository;
    private readonly IProductRepository _productRepository;

    public WishlistService(
        IWishlistRepository wishlistRepository,
        IProductRepository productRepository)
    {
        _wishlistRepository = wishlistRepository;
        _productRepository = productRepository;
    }

    public async Task<List<WishlistDto>> GetWishlistAsync(Guid userId)
    {
        var wishlist = await _wishlistRepository.GetByUserIdAsync(userId);
        return wishlist
            .Where(x => !x.IsDeleted)
            .Select(MapToDto)
            .ToList();
    }

    public async Task<WishlistDto> AddToWishlistAsync(Guid userId, AddToWishlistDto dto)
    {
        var product = await _productRepository.GetByIdAsync(dto.ProductId);
        if (product == null)
            throw new KeyNotFoundException($"Product with id {dto.ProductId} not found");

        var existing = await _wishlistRepository.GetByProductIdAsync(userId, dto.ProductId);
        if (existing != null)
            throw new InvalidOperationException("Product already in wishlist");

        var wishlist = new Wishlist
        {
            UserId = userId,
            ProductId = dto.ProductId
        };

        var created = await _wishlistRepository.CreateAsync(wishlist);
        return MapToDto(created);
    }

    public async Task RemoveFromWishlistAsync(Guid userId, Guid productId)
    {
        var wishlist = await _wishlistRepository.GetByProductIdAsync(userId, productId);
        if (wishlist == null)
            throw new KeyNotFoundException("Product not in wishlist");

        await _wishlistRepository.DeleteAsync(wishlist.Id);
    }

    private static WishlistDto MapToDto(Wishlist wishlist)
    {
        return new WishlistDto
        {
            Id = wishlist.Id,
            ProductId = wishlist.ProductId,
            ProductName = wishlist.Product?.Name ?? "Unknown",
            ProductThumbnail = wishlist.Product?.Thumbnail ?? string.Empty,
            Price = wishlist.Product?.Price ?? 0,
            CreatedAt = wishlist.CreatedAt
        };
    }
}
