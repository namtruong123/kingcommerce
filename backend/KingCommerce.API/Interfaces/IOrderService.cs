using KingCommerce.API.DTOs.Order;
using KingCommerce.API.Helpers;

namespace KingCommerce.API.Interfaces;

public interface IOrderService
{
    Task<OrderDto?> GetOrderByIdAsync(Guid id);

    Task<OrderDto?> GetOrderByCodeAsync(string orderCode);

    Task<List<OrderDto>> GetUserOrdersAsync(Guid userId);

    Task<OrderDto> CreateOrderAsync(Guid userId, CreateOrderDto dto);

    Task<OrderDto> UpdateOrderStatusAsync(Guid id, string newStatus);

    Task<PagedResult<OrderDto>> SearchAsync(OrderQueryParams query);

    Task<PagedResult<OrderDto>> SearchByUserIdAsync(Guid userId, OrderQueryParams query);
}
