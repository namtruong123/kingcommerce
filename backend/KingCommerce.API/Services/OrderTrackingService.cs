using System.Text.Json;
using KingCommerce.API.Data;
using KingCommerce.API.DTOs.Notification;
using KingCommerce.API.DTOs.OrderTracking;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Services;

public class OrderTrackingService
{
    private readonly ApplicationDbContext _context;
    private readonly NotificationService _notificationService;
    private readonly EmailService _emailService;

    public OrderTrackingService(
        ApplicationDbContext context,
        NotificationService notificationService,
        EmailService emailService)
    {
        _context = context;
        _notificationService = notificationService;
        _emailService = emailService;
    }

    public async Task<OrderTrackingDto> GetOrderTrackingAsync(Guid orderId, Guid? userId = null)
    {
        var order = await _context.Orders
            .AsNoTracking()
            .Include(x => x.Tracking!)
                .ThenInclude(x => x.Events)
            .FirstOrDefaultAsync(x => x.Id == orderId);

        if (order == null)
            throw new KeyNotFoundException("Order not found");

        if (userId.HasValue && order.UserId.HasValue && order.UserId != userId)
            throw new UnauthorizedAccessException("You cannot access this order");

        if (order.Tracking == null)
            return BuildDefaultTracking(order);

        return Map(order.Tracking, order);
    }

    public async Task<OrderTrackingDto> UpdateOrderTrackingAsync(Guid orderId, UpdateOrderTrackingDto dto)
    {
        var order = await _context.Orders
            .Include(x => x.Tracking!)
                .ThenInclude(x => x.Events)
            .FirstOrDefaultAsync(x => x.Id == orderId);

        if (order == null)
            throw new KeyNotFoundException("Order not found");

        var tracking = order.Tracking ?? new OrderTracking
        {
            OrderId = order.Id,
            Status = "Pending"
        };

        var previousStatus = tracking.Status;
        tracking.TrackingNumber = dto.TrackingNumber.Trim();
        tracking.Carrier = dto.Carrier.Trim();
        tracking.CarrierUrl = dto.CarrierUrl.Trim();
        tracking.Status = string.IsNullOrWhiteSpace(dto.Status) ? tracking.Status : dto.Status.Trim();
        tracking.CurrentLocation = dto.CurrentLocation.Trim();
        tracking.ShippedDate = dto.ShippedDate ?? tracking.ShippedDate;
        tracking.DeliveredDate = dto.DeliveredDate ?? tracking.DeliveredDate;
        tracking.EstimatedDeliveryDate = dto.EstimatedDeliveryDate ?? tracking.EstimatedDeliveryDate;
        tracking.UpdatedAt = DateTime.UtcNow;

        if (order.Tracking == null)
            _context.OrderTrackings.Add(tracking);

        ApplyOrderStatus(order, tracking.Status);

        if (!tracking.Status.Equals(previousStatus, StringComparison.OrdinalIgnoreCase))
        {
            tracking.Events.Add(new TrackingEvent
            {
                Status = tracking.Status,
                Location = tracking.CurrentLocation,
                Description = BuildEventDescription(tracking.Status),
                EventTime = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();

        if (order.UserId.HasValue)
        {
            await _notificationService.CreateAsync(new CreateNotificationDto
            {
                UserId = order.UserId,
                Type = "ShipmentUpdated",
                Title = $"Cập nhật vận chuyển {order.OrderCode}",
                Message = $"Đơn hàng đang ở trạng thái {tracking.Status}.",
                Data = JsonSerializer.Serialize(new { orderId = order.Id, orderCode = order.OrderCode, trackingId = tracking.Id })
            });
        }

        if (tracking.Status.Equals("InTransit", StringComparison.OrdinalIgnoreCase) ||
            tracking.Status.Equals("Shipping", StringComparison.OrdinalIgnoreCase) ||
            tracking.Status.Equals("OutForDelivery", StringComparison.OrdinalIgnoreCase))
        {
            await _emailService.SendShipmentNotificationAsync(order, tracking);
        }

        if (tracking.Status.Equals("Delivered", StringComparison.OrdinalIgnoreCase))
            await _emailService.SendDeliveryNotificationAsync(order);

        return Map(tracking, order);
    }

    public async Task<TrackingEventDto> AddTrackingEventAsync(Guid orderId, CreateTrackingEventDto dto)
    {
        var tracking = await _context.OrderTrackings
            .Include(x => x.Order)
            .FirstOrDefaultAsync(x => x.OrderId == orderId);

        if (tracking == null)
            throw new KeyNotFoundException("Tracking record not found");

        var trackingEvent = new TrackingEvent
        {
            OrderTrackingId = tracking.Id,
            Status = dto.Status.Trim(),
            Location = dto.Location.Trim(),
            Description = dto.Description.Trim(),
            EventTime = dto.EventTime ?? DateTime.UtcNow
        };

        tracking.Status = string.IsNullOrWhiteSpace(dto.Status) ? tracking.Status : dto.Status.Trim();
        tracking.CurrentLocation = string.IsNullOrWhiteSpace(dto.Location) ? tracking.CurrentLocation : dto.Location.Trim();
        tracking.UpdatedAt = DateTime.UtcNow;
        ApplyOrderStatus(tracking.Order, tracking.Status);

        _context.TrackingEvents.Add(trackingEvent);
        await _context.SaveChangesAsync();

        return MapEvent(trackingEvent);
    }

    private static void ApplyOrderStatus(Order order, string trackingStatus)
    {
        if (trackingStatus.Equals("Delivered", StringComparison.OrdinalIgnoreCase))
            order.Status = OrderStatus.Completed;
        else if (trackingStatus.Equals("Failed", StringComparison.OrdinalIgnoreCase))
            order.Status = OrderStatus.Cancelled;
        else if (!trackingStatus.Equals("Pending", StringComparison.OrdinalIgnoreCase))
            order.Status = OrderStatus.Shipping;

        order.UpdatedAt = DateTime.UtcNow;
    }

    private static string BuildEventDescription(string status)
    {
        return status.ToLowerInvariant() switch
        {
            "pending" => "Đơn hàng đang chờ bàn giao cho đơn vị vận chuyển.",
            "intransit" or "shipping" => "Đơn hàng đang được vận chuyển.",
            "outfordelivery" => "Đơn hàng đang được giao đến bạn.",
            "delivered" => "Đơn hàng đã giao thành công.",
            "failed" => "Đơn hàng giao không thành công.",
            _ => "Trạng thái vận chuyển đã được cập nhật."
        };
    }

    private static OrderTrackingDto BuildDefaultTracking(Order order)
    {
        return new OrderTrackingDto
        {
            OrderId = order.Id,
            OrderCode = order.OrderCode,
            Status = order.Status.ToString(),
            CurrentLocation = "Huy Phát Electronics",
            Events = new List<TrackingEventDto>
            {
                new()
                {
                    EventTime = order.CreatedAt,
                    Status = order.Status.ToString(),
                    Location = "Hệ thống Huy Phát",
                    Description = "Đơn hàng đã được tạo và đang chờ xử lý."
                }
            }
        };
    }

    private static OrderTrackingDto Map(OrderTracking tracking, Order order)
    {
        return new OrderTrackingDto
        {
            Id = tracking.Id,
            OrderId = order.Id,
            OrderCode = order.OrderCode,
            TrackingNumber = tracking.TrackingNumber,
            Carrier = tracking.Carrier,
            CarrierUrl = tracking.CarrierUrl,
            Status = tracking.Status,
            CurrentLocation = tracking.CurrentLocation,
            ShippedDate = tracking.ShippedDate,
            DeliveredDate = tracking.DeliveredDate,
            EstimatedDeliveryDate = tracking.EstimatedDeliveryDate,
            Events = tracking.Events
                .Where(x => !x.IsDeleted)
                .OrderByDescending(x => x.EventTime)
                .Select(MapEvent)
                .ToList()
        };
    }

    private static TrackingEventDto MapEvent(TrackingEvent trackingEvent)
    {
        return new TrackingEventDto
        {
            Id = trackingEvent.Id,
            EventTime = trackingEvent.EventTime,
            Status = trackingEvent.Status,
            Location = trackingEvent.Location,
            Description = trackingEvent.Description
        };
    }
}
