using KingCommerce.API.DTOs.Cart;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Services;

public class CartService
{
    private readonly ICartRepository _cartRepository;
    private readonly IProductRepository _productRepository;

    public CartService(ICartRepository cartRepository, IProductRepository productRepository)
    {
        _cartRepository = cartRepository;
        _productRepository = productRepository;
    }

    public async Task<CartDto?> GetCartAsync(Guid userId)
    {
        var cart = await _cartRepository.GetCartWithItemsAsync(userId);
        return cart != null ? MapToDto(cart) : null;
    }

    public async Task<CartDto> AddToCartAsync(Guid userId, AddToCartDto dto)
    {
        var cart = await _cartRepository.GetOrCreateCartAsync(userId);
        if (cart == null)
            throw new InvalidOperationException("Failed to create or get cart");

        var product = await _productRepository.GetByIdAsync(dto.ProductId);
        if (product == null)
            throw new KeyNotFoundException($"Product with id {dto.ProductId} not found");

        // Check if item already exists in cart
        var existingItem = cart.Items.FirstOrDefault(x =>
            x.ProductId == dto.ProductId && x.ProductVariantId == dto.ProductVariantId);

        if (existingItem != null)
        {
            existingItem.Quantity += dto.Quantity;
        }
        else
        {
            var cartItem = new CartItem
            {
                CartId = cart.Id,
                ProductId = dto.ProductId,
                ProductVariantId = dto.ProductVariantId,
                Quantity = dto.Quantity,
                Price = product.Price  // Snapshot current price
            };
            cart.Items.Add(cartItem);
        }

        await _cartRepository.UpdateAsync(cart);
        return MapToDto(cart);
    }

    public async Task<CartDto> RemoveFromCartAsync(Guid userId, Guid cartItemId)
    {
        var cart = await _cartRepository.GetCartWithItemsAsync(userId);
        if (cart == null)
            throw new KeyNotFoundException("Cart not found");

        var item = cart.Items.FirstOrDefault(x => x.Id == cartItemId);
        if (item == null)
            throw new KeyNotFoundException("Cart item not found");

        cart.Items.Remove(item);
        await _cartRepository.UpdateAsync(cart);
        return MapToDto(cart);
    }

    public async Task<CartDto> UpdateQuantityAsync(
        Guid userId,
        Guid cartItemId,
        int quantity)
    {
        var cart = await _cartRepository.GetCartWithItemsAsync(userId);
        if (cart == null)
            throw new KeyNotFoundException("Cart not found");

        var item = cart.Items.FirstOrDefault(x => x.Id == cartItemId);
        if (item == null)
            throw new KeyNotFoundException("Cart item not found");

        if (quantity <= 0)
        {
            cart.Items.Remove(item);
        }
        else
        {
            item.Quantity = quantity;
        }

        await _cartRepository.UpdateAsync(cart);
        return MapToDto(cart);
    }

    public async Task ClearCartAsync(Guid userId)
    {
        await _cartRepository.ClearCartAsync(userId);
    }

    private static CartDto MapToDto(Cart cart)
    {
        return new CartDto
        {
            Id = cart.Id,
            Items = cart.Items
                .Where(x => !x.IsDeleted)
                .Select(item => new CartItemDto
                {
                    Id = item.Id,
                    ProductId = item.ProductId,
                    ProductName = item.Product?.Name ?? "Unknown",
                    ProductThumbnail = item.Product?.Thumbnail ?? string.Empty,
                    ProductVariantId = item.ProductVariantId,
                    ProductVariantName = item.ProductVariant?.Name,
                    Quantity = item.Quantity,
                    Price = item.Price
                })
                .ToList()
        };
    }
}
