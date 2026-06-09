using KingCommerce.API.DTOs.Order;
using KingCommerce.API.DTOs.Voucher;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;
using System.Net.Mail;

namespace KingCommerce.API.Services;

public class OrderService
{
    private const string DistrictPlaceholder = "Không áp dụng theo mô hình hành chính 2025";

    private readonly IUnitOfWork _unitOfWork;
    private readonly IOrderRepository _orderRepository;
    private readonly ICartRepository _cartRepository;
    private readonly IProductRepository _productRepository;
    private readonly IVoucherRepository _voucherRepository;
    private readonly IInventoryTransactionRepository _inventoryRepository;
    private readonly EmailService _emailService;

    public OrderService(
        IUnitOfWork unitOfWork,
        IOrderRepository orderRepository,
        ICartRepository cartRepository,
        IProductRepository productRepository,
        IVoucherRepository voucherRepository,
        IInventoryTransactionRepository inventoryRepository,
        EmailService emailService)
    {
        _unitOfWork = unitOfWork;
        _orderRepository = orderRepository;
        _cartRepository = cartRepository;
        _productRepository = productRepository;
        _voucherRepository = voucherRepository;
        _inventoryRepository = inventoryRepository;
        _emailService = emailService;
    }

    public async Task<OrderDto?> GetOrderByIdAsync(Guid id)
    {
        var order = await _orderRepository.GetByIdAsync(id);
        return order != null ? MapToDto(order) : null;
    }

    public async Task<OrderDto?> GetOrderByCodeAsync(string orderCode)
    {
        var order = await _orderRepository.GetByOrderCodeAsync(orderCode);
        return order != null ? MapToDto(order) : null;
    }

    public async Task<List<OrderDto>> GetUserOrdersAsync(Guid userId)
    {
        var orders = await _orderRepository.GetByUserIdAsync(userId);
        return orders.Where(x => !x.IsDeleted).Select(MapToDto).ToList();
    }

    public async Task<OrderDto> CreateOrderAsync(Guid userId, CreateOrderDto dto)
    {
        return await _unitOfWork.ExecuteTransactionAsync(async () =>
        {
            var cart = await _cartRepository.GetCartWithItemsAsync(userId);
            if (cart == null || !cart.Items.Any())
                throw new InvalidOperationException("Cart is empty");

            // Validate items and calculate subtotal
            decimal subtotal = 0;
            var orderItems = new List<OrderItem>();

            foreach (var cartItem in cart.Items)
            {
                var product = await _productRepository.GetByIdAsync(cartItem.ProductId);
                if (product == null)
                    throw new KeyNotFoundException($"Product {cartItem.ProductId} not found");

                if (product.Stock < cartItem.Quantity)
                    throw new InvalidOperationException(
                        $"Insufficient stock for product {product.Name}");

                subtotal += cartItem.Price * cartItem.Quantity;
                var variant = cartItem.ProductVariantId.HasValue
                    ? product.ProductVariants.FirstOrDefault(v => v.Id == cartItem.ProductVariantId.Value)
                    : null;

                var orderItem = new OrderItem
                {
                    ProductId = cartItem.ProductId,
                    ProductVariantId = cartItem.ProductVariantId,
                    ProductName = product.Name,
                    ProductCode = FirstNonEmpty(variant?.Sku, product.ProductCode),
                    Thumbnail = product.Thumbnail,
                    Price = cartItem.Price,
                    Quantity = cartItem.Quantity
                };
                orderItems.Add(orderItem);
            }

            // Apply voucher if provided
            decimal discountAmount = 0;
            if (!string.IsNullOrEmpty(dto.VoucherCode))
            {
                var voucher = await _voucherRepository.GetByCodeAsync(dto.VoucherCode);
                if (voucher == null || !voucher.IsActive)
                    throw new KeyNotFoundException("Invalid voucher code");

                if (subtotal < voucher.MinOrderAmount)
                    throw new InvalidOperationException(
                        $"Minimum order amount {voucher.MinOrderAmount} required");

                discountAmount = voucher.Type == VoucherType.Percentage
                    ? (subtotal * voucher.DiscountValue / 100)
                    : voucher.DiscountValue;

                if (voucher.MaxDiscountAmount.HasValue &&
                    discountAmount > voucher.MaxDiscountAmount.Value)
                    discountAmount = voucher.MaxDiscountAmount.Value;

                voucher.UsedCount++;
                await _voucherRepository.UpdateAsync(voucher);
            }

            var totalAmount = subtotal + dto.ShippingFee - discountAmount;

            var order = new Order
            {
                OrderCode = GenerateOrderCode(),
                UserId = userId,
                AddressId = dto.AddressId,
                Items = orderItems,
                SubTotal = subtotal,
                ShippingFee = dto.ShippingFee,
                DiscountAmount = discountAmount,
                TotalAmount = totalAmount,
                Status = OrderStatus.Pending,
                PaymentStatus = PaymentStatus.Pending
            };

            var created = await _orderRepository.CreateAsync(order);

            // Update inventory and create transactions
            foreach (var orderItem in orderItems)
            {
                var product = await _productRepository.GetByIdAsync(orderItem.ProductId);
                if (product != null)
                {
                    product.Stock -= orderItem.Quantity;
                    await _productRepository.UpdateAsync(product);

                    var transaction = new InventoryTransaction
                    {
                        ProductId = orderItem.ProductId,
                        Quantity = -orderItem.Quantity,
                        Type = InventoryTransactionType.Order,
                        Note = $"Order {created.OrderCode} created"
                    };
                    await _inventoryRepository.CreateAsync(transaction);
                }
            }

            // Clear cart
            await _cartRepository.ClearCartAsync(userId);

            return MapToDto(created);
        });
    }

    public async Task<OrderDto> CreateCheckoutOrderAsync(CheckoutOrderDto dto, Guid? userId = null)
    {
        var createdOrder = await _unitOfWork.ExecuteTransactionAsync(async () =>
        {
            var validation = await ValidateCheckoutAsync(dto);
            if (!validation.IsValid)
                throw new InvalidOperationException(validation.Message);

            if (dto.Items.Count == 0)
                throw new InvalidOperationException("Order is empty");

            if (string.IsNullOrWhiteSpace(dto.Customer.Phone) ||
                string.IsNullOrWhiteSpace(dto.Customer.FirstName) ||
                string.IsNullOrWhiteSpace(dto.Customer.LastName) ||
                string.IsNullOrWhiteSpace(dto.Customer.Email) ||
                string.IsNullOrWhiteSpace(dto.Customer.Address) ||
                string.IsNullOrWhiteSpace(dto.Customer.Province) ||
                string.IsNullOrWhiteSpace(dto.Customer.Ward))
                throw new InvalidOperationException("Customer information is incomplete");

            if (!IsValidEmail(dto.Customer.Email))
                throw new InvalidOperationException("Customer email is invalid");

            if (!IsSupportedShippingMethod(dto.Customer.ShippingMethod))
                throw new InvalidOperationException("Unsupported shipping method");

            if (!IsSupportedPaymentMethod(dto.Customer.PaymentMethod))
                throw new InvalidOperationException("Unsupported payment method");

            if (dto.Customer.NeedInvoice &&
                (string.IsNullOrWhiteSpace(dto.Customer.InvoiceCompanyName) ||
                 string.IsNullOrWhiteSpace(dto.Customer.TaxCode) ||
                 string.IsNullOrWhiteSpace(dto.Customer.InvoiceAddress)))
                throw new InvalidOperationException("Invoice information is incomplete");

            var normalizedDistrict = string.IsNullOrWhiteSpace(dto.Customer.District)
                ? DistrictPlaceholder
                : dto.Customer.District.Trim();

            decimal subtotal = 0;
            var orderItems = new List<OrderItem>();
            var voucherItems = new List<ValidateVoucherItemDto>();

            foreach (var item in dto.Items)
            {
                if (item.Quantity <= 0)
                    throw new InvalidOperationException("Invalid item quantity");

                var product = await _productRepository.GetByIdAsync(item.ProductId);
                if (product == null)
                    throw new KeyNotFoundException($"Product {item.ProductId} not found");

                var variant = item.ProductVariantId.HasValue
                    ? product.ProductVariants.FirstOrDefault(v => v.Id == item.ProductVariantId.Value)
                    : null;

                if (variant is null && !product.ProductOptions.Any())
                    variant = product.ProductVariants.FirstOrDefault(v => v.IsDefault) ?? product.ProductVariants.FirstOrDefault();

                if (product.ProductOptions.Any() && variant is null)
                    throw new InvalidOperationException($"Please select a variant for product {product.Name}");

                if (variant is not null && variant.ProductId != product.Id)
                    throw new InvalidOperationException($"Invalid variant for product {product.Name}");

                var availableStock = variant?.Stock ?? product.Stock;
                if (availableStock < item.Quantity)
                    throw new InvalidOperationException($"Insufficient stock for product {product.Name}");

                var itemPrice = variant?.Price ?? product.Price;
                var itemName = BuildOrderItemName(product.Name, variant?.Name);
                var itemThumbnail = variant?.Image ?? product.Thumbnail;
                var itemTotal = itemPrice * item.Quantity;
                subtotal += itemTotal;
                orderItems.Add(new OrderItem
                {
                    ProductId = product.Id,
                    ProductVariantId = variant?.Id,
                    ProductName = itemName,
                    ProductCode = string.IsNullOrWhiteSpace(variant?.Sku) ? product.ProductCode : variant!.Sku,
                    Thumbnail = itemThumbnail,
                    Price = itemPrice,
                    Quantity = item.Quantity,
                    TotalPrice = itemTotal
                });
                voucherItems.Add(new ValidateVoucherItemDto
                {
                    ProductId = product.Id,
                    ProductVariantId = variant?.Id,
                    CategoryId = product.CategoryId,
                    BrandId = product.BrandId,
                    Price = itemPrice,
                    Quantity = item.Quantity
                });
            }

            decimal discountAmount = 0;
            var voucherCode = dto.VoucherCode?.Trim().ToUpperInvariant();
            if (!string.IsNullOrWhiteSpace(voucherCode))
            {
                var voucher = await _voucherRepository.GetByCodeAsync(voucherCode);
                if (voucher == null)
                    throw new KeyNotFoundException("Invalid voucher code");

                discountAmount = VoucherService.CalculateDiscountForVoucher(voucher, voucherItems, subtotal);
                voucher.UsedCount++;
                await _voucherRepository.UpdateAsync(voucher);
            }

            var shippingFee = ResolveShippingFee(dto.Customer.ShippingMethod, dto.Customer.Province, dto.ShippingFee);
            var totalAmount = Math.Max(subtotal + shippingFee - discountAmount, 0);
            var customerName = $"{dto.Customer.LastName} {dto.Customer.FirstName}".Trim();
            var shippingAddress = string.Join(", ", new[]
            {
                dto.Customer.Address,
                dto.Customer.AddressNote,
                dto.Customer.Ward,
                normalizedDistrict,
                dto.Customer.Province,
                dto.Customer.Country
            }.Where(value => !string.IsNullOrWhiteSpace(value)));

            var order = new Order
            {
                OrderCode = GenerateOrderCode(),
                UserId = userId,
                Items = orderItems,
                SubTotal = subtotal,
                ShippingFee = shippingFee,
                DiscountAmount = discountAmount,
                TotalAmount = totalAmount,
                CustomerName = customerName,
                CustomerPhone = dto.Customer.Phone.Trim(),
                CustomerEmail = dto.Customer.Email.Trim(),
                CompanyName = (dto.Customer.NeedInvoice ? dto.Customer.InvoiceCompanyName : dto.Customer.CompanyName).Trim(),
                ShippingAddress = shippingAddress,
                Province = dto.Customer.Province,
                District = normalizedDistrict,
                Ward = dto.Customer.Ward.Trim(),
                PaymentMethod = dto.Customer.PaymentMethod,
                ShippingMethod = dto.Customer.ShippingMethod,
                NeedInvoice = dto.Customer.NeedInvoice,
                TaxCode = dto.Customer.TaxCode.Trim(),
                InvoiceAddress = dto.Customer.InvoiceAddress.Trim(),
                InvoiceEmail = dto.Customer.InvoiceEmail.Trim(),
                VoucherCode = voucherCode ?? string.Empty,
                CustomerNote = BuildCustomerNote(dto),
                OrderSource = NormalizeOrderSource(dto.Source),
                OrderIntent = NormalizeOrderIntent(dto.Intent),
                CheckoutSessionId = dto.CheckoutSessionId.Trim(),
                Status = OrderStatus.Pending,
                PaymentStatus = PaymentStatus.Pending
            };

            var created = await _orderRepository.CreateAsync(order);

            foreach (var orderItem in orderItems)
            {
                var product = await _productRepository.GetByIdAsync(orderItem.ProductId);
                if (product == null) continue;

                product.Stock -= orderItem.Quantity;
                if (orderItem.ProductVariantId.HasValue)
                {
                    var variant = product.ProductVariants.FirstOrDefault(v => v.Id == orderItem.ProductVariantId.Value);
                    if (variant != null)
                        variant.Stock -= orderItem.Quantity;
                }
                await _productRepository.UpdateAsync(product);

                await _inventoryRepository.CreateAsync(new InventoryTransaction
                {
                    ProductId = orderItem.ProductId,
                    Quantity = -orderItem.Quantity,
                    Type = InventoryTransactionType.Order,
                    Note = $"Order {created.OrderCode} created from checkout"
                });
            }

            return created;
        });

        await _emailService.SendCheckoutOrderCreatedAsync(createdOrder);
        return MapToDto(createdOrder);
    }

    public async Task<CheckoutValidationDto> ValidateCheckoutAsync(CheckoutOrderDto dto)
    {
        var result = new CheckoutValidationDto();
        if (dto.Items.Count == 0)
        {
            result.Message = "Giỏ hàng đang trống.";
            return result;
        }

        decimal subtotal = 0;
        var voucherItems = new List<ValidateVoucherItemDto>();

        foreach (var item in dto.Items)
        {
            if (item.Quantity <= 0)
            {
                result.Items.Add(new CheckoutValidationItemDto
                {
                    ProductId = item.ProductId,
                    ProductVariantId = item.ProductVariantId,
                    RequestedQuantity = item.Quantity,
                    IsAvailable = false,
                    Message = "Số lượng không hợp lệ."
                });
                continue;
            }

            var product = await _productRepository.GetByIdAsync(item.ProductId);
            if (product == null)
            {
                result.Items.Add(new CheckoutValidationItemDto
                {
                    ProductId = item.ProductId,
                    ProductVariantId = item.ProductVariantId,
                    RequestedQuantity = item.Quantity,
                    IsAvailable = false,
                    Message = "Sản phẩm không tồn tại."
                });
                continue;
            }

            var variant = ResolveCheckoutVariant(product, item.ProductVariantId);
            if (product.ProductOptions.Any() && variant is null)
            {
                result.Items.Add(new CheckoutValidationItemDto
                {
                    ProductId = product.Id,
                    ProductVariantId = item.ProductVariantId,
                    ProductName = product.Name,
                    ProductCode = product.ProductCode,
                    RequestedQuantity = item.Quantity,
                    IsAvailable = false,
                    Message = "Vui lòng chọn phân loại sản phẩm."
                });
                continue;
            }

            var availableStock = variant?.Stock ?? product.Stock;
            var unitPrice = variant?.Price ?? product.Price;
            var isAvailable = availableStock >= item.Quantity;
            var productCode = FirstNonEmpty(variant?.Sku, product.ProductCode);
            subtotal += isAvailable ? unitPrice * item.Quantity : 0;

            result.Items.Add(new CheckoutValidationItemDto
            {
                ProductId = product.Id,
                ProductVariantId = variant?.Id,
                ProductName = BuildOrderItemName(product.Name, variant?.Name),
                ProductCode = productCode,
                RequestedQuantity = item.Quantity,
                AvailableStock = availableStock,
                UnitPrice = unitPrice,
                IsAvailable = isAvailable,
                Message = isAvailable
                    ? "Có thể đặt hàng."
                    : $"Sản phẩm chỉ còn {availableStock} sản phẩm."
            });

            if (isAvailable)
            {
                voucherItems.Add(new ValidateVoucherItemDto
                {
                    ProductId = product.Id,
                    ProductVariantId = variant?.Id,
                    CategoryId = product.CategoryId,
                    BrandId = product.BrandId,
                    Price = unitPrice,
                    Quantity = item.Quantity
                });
            }
        }

        var discountAmount = 0m;
        var voucherCode = dto.VoucherCode?.Trim().ToUpperInvariant();
        if (!string.IsNullOrWhiteSpace(voucherCode) && voucherItems.Count > 0)
        {
            var voucher = await _voucherRepository.GetByCodeAsync(voucherCode);
            if (voucher == null)
                result.Warnings.Add("Mã giảm giá không hợp lệ.");
            else
                discountAmount = VoucherService.CalculateDiscountForVoucher(voucher, voucherItems, subtotal);
        }

        result.SubTotal = subtotal;
        result.ShippingFee = ResolveShippingFee(dto.Customer.ShippingMethod, dto.Customer.Province, dto.ShippingFee);
        result.DiscountAmount = discountAmount;
        result.TotalAmount = Math.Max(subtotal + result.ShippingFee - discountAmount, 0);
        result.IsValid = result.Items.Count > 0 && result.Items.All(x => x.IsAvailable);
        result.Message = result.IsValid
            ? "Sản phẩm đủ tồn kho, có thể đặt hàng."
            : FirstNonEmpty(result.Items.FirstOrDefault(x => !x.IsAvailable)?.Message, "Một số sản phẩm chưa đủ tồn kho.");

        return result;
    }

    public async Task<OrderDto> UpdateOrderStatusAsync(Guid id, string newStatus)
    {
        var order = await _orderRepository.GetByIdForUpdateAsync(id);
        if (order == null)
            throw new KeyNotFoundException("Order not found");

        if (!Enum.TryParse<OrderStatus>(newStatus, true, out var status))
            throw new InvalidOperationException($"Invalid status: {newStatus}");

        order.Status = status;
        order.UpdatedAt = DateTime.UtcNow;
        await _orderRepository.SaveAsync();

        var updated = await _orderRepository.GetByIdAsync(id);
        return MapToDto(updated!);
    }

    public async Task<OrderDto> CancelUserOrderAsync(Guid userId, Guid id)
    {
        var order = await _orderRepository.GetByIdForUpdateAsync(id);
        if (order == null || order.UserId != userId || order.IsDeleted)
            throw new KeyNotFoundException("Order not found");

        if (order.Status is not (OrderStatus.Pending or OrderStatus.Confirmed))
            throw new InvalidOperationException("Order can no longer be cancelled");

        order.Status = OrderStatus.Cancelled;
        order.UpdatedAt = DateTime.UtcNow;
        await _orderRepository.SaveAsync();

        var updated = await _orderRepository.GetByIdAsync(id);
        return MapToDto(updated!);
    }

    public async Task<OrderDto> UpdatePaymentStatusAsync(Guid id, string newStatus)
    {
        var order = await _orderRepository.GetByIdForUpdateAsync(id);
        if (order == null)
            throw new KeyNotFoundException("Order not found");

        if (!Enum.TryParse<PaymentStatus>(newStatus, true, out var paymentStatus))
            throw new InvalidOperationException($"Invalid payment status: {newStatus}");

        order.PaymentStatus = paymentStatus;
        if (paymentStatus == PaymentStatus.Paid)
            order.Status = OrderStatus.Confirmed;
        order.UpdatedAt = DateTime.UtcNow;

        await _orderRepository.SaveAsync();

        var updated = await _orderRepository.GetByIdAsync(id);
        return MapToDto(updated!);
    }

    public async Task<PagedResult<OrderDto>> SearchAsync(OrderQueryParams query)
    {
        var result = await _orderRepository.SearchAsync(query);
        var items = result.Items.Select(MapToDto).ToList();

        return new PagedResult<OrderDto>
        {
            Items = items,
            Page = result.Page,
            PageSize = result.PageSize,
            TotalItems = result.TotalItems
        };
    }

    public async Task<PagedResult<OrderDto>> SearchByUserIdAsync(Guid userId, OrderQueryParams query)
    {
        var result = await _orderRepository.SearchByUserIdAsync(userId, query);
        var items = result.Items.Select(MapToDto).ToList();

        return new PagedResult<OrderDto>
        {
            Items = items,
            Page = result.Page,
            PageSize = result.PageSize,
            TotalItems = result.TotalItems
        };
    }

    public async Task DeleteAsync(Guid id)
    {
        var order = await _orderRepository.GetByIdForUpdateAsync(id);
        if (order == null)
            throw new KeyNotFoundException($"Order {id} not found");

        order.IsDeleted = true;
        order.UpdatedAt = DateTime.UtcNow;
        await _orderRepository.SaveAsync();
    }

    private static string GenerateOrderCode()
    {
        return $"ORD-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(1000, 9999)}";
    }

    private static bool IsSupportedShippingMethod(string value)
    {
        return value is "pickup" or "inner_city" or "nationwide";
    }

    private static bool IsSupportedPaymentMethod(string value)
    {
        return value is "cod" or "bank" or "online";
    }

    private static OrderDto MapToDto(Order order)
    {
        return new OrderDto
        {
            Id = order.Id,
            OrderCode = order.OrderCode,
            UserId = order.UserId,
            AddressId = order.AddressId,
            CustomerName = order.CustomerName,
            CustomerPhone = order.CustomerPhone,
            CustomerEmail = order.CustomerEmail,
            CompanyName = order.CompanyName,
            ShippingAddress = order.ShippingAddress,
            Province = order.Province,
            District = order.District,
            Ward = order.Ward,
            PaymentMethod = order.PaymentMethod,
            ShippingMethod = order.ShippingMethod,
            NeedInvoice = order.NeedInvoice,
            TaxCode = order.TaxCode,
            InvoiceAddress = order.InvoiceAddress,
            InvoiceEmail = order.InvoiceEmail,
            VoucherCode = order.VoucherCode,
            CustomerNote = order.CustomerNote,
            OrderSource = order.OrderSource,
            OrderIntent = order.OrderIntent,
            CheckoutSessionId = order.CheckoutSessionId,
            Items = order.Items
                .Where(x => !x.IsDeleted)
                .Select(item => new OrderItemDto
                {
                    Id = item.Id,
                    ProductId = item.ProductId,
                    ProductName = item.ProductName,
                    ProductCode = FirstNonEmpty(item.ProductVariant?.Sku, item.ProductCode, item.Product?.ProductCode),
                    ProductThumbnail = item.Thumbnail,
                    ProductVariantId = item.ProductVariantId,
                    ProductVariantName = item.ProductVariant?.Name,
                    Quantity = item.Quantity,
                    Price = item.Price
                })
                .ToList(),
            SubTotal = order.SubTotal,
            ShippingFee = order.ShippingFee,
            DiscountAmount = order.DiscountAmount,
            TotalAmount = order.TotalAmount,
            Status = order.Status,
            PaymentStatus = order.PaymentStatus,
            CreatedAt = order.CreatedAt,
            UpdatedAt = order.UpdatedAt
        };
    }

    private static string FirstNonEmpty(params string?[] values)
    {
        return values.FirstOrDefault(value => !string.IsNullOrWhiteSpace(value))?.Trim() ?? string.Empty;
    }

    private static bool IsValidEmail(string value)
    {
        try
        {
            _ = new MailAddress(value.Trim());
            return true;
        }
        catch
        {
            return false;
        }
    }

    private static string BuildOrderItemName(string productName, string? variantName)
    {
        var cleanProductName = productName.Trim();
        var cleanVariantName = variantName?.Trim();
        if (string.IsNullOrWhiteSpace(cleanVariantName)) return cleanProductName;

        return string.Equals(cleanProductName, cleanVariantName, StringComparison.OrdinalIgnoreCase)
            ? cleanProductName
            : $"{cleanProductName} - {cleanVariantName}";
    }

    private static ProductVariant? ResolveCheckoutVariant(Product product, Guid? variantId)
    {
        if (variantId.HasValue)
            return product.ProductVariants.FirstOrDefault(v => v.Id == variantId.Value);

        if (!product.ProductOptions.Any())
            return product.ProductVariants.FirstOrDefault(v => v.IsDefault) ?? product.ProductVariants.FirstOrDefault();

        return product.ProductVariants.FirstOrDefault(v => v.IsDefault && v.Stock > 0)
            ?? product.ProductVariants.FirstOrDefault(v => v.Stock > 0)
            ?? product.ProductVariants.FirstOrDefault(v => v.IsDefault);
    }

    private static decimal ResolveShippingFee(string shippingMethod, string province, decimal requestedFee)
    {
        if (shippingMethod == "pickup") return 0;
        if (shippingMethod == "inner_city") return 35000;

        var normalizedProvince = (province ?? string.Empty).Trim().ToLowerInvariant();
        if (normalizedProvince.Contains("hồ chí minh") || normalizedProvince.Contains("ho chi minh") || normalizedProvince.Contains("hcm"))
            return 35000;

        return requestedFee > 0 ? requestedFee : 50000;
    }

    private static string NormalizeOrderSource(string? value)
    {
        var normalized = (value ?? "web").Trim().ToLowerInvariant();
        return normalized is "web" or "chat" or "chat_ai" or "landing_page" or "product_page" or "admin" ? normalized : "web";
    }

    private static string NormalizeOrderIntent(string? value)
    {
        var normalized = (value ?? "checkout").Trim().ToLowerInvariant();
        return normalized is "checkout" or "buy_now" or "quote" or "ai_suggestion" or "chat_checkout" ? normalized : "checkout";
    }

    private static string BuildCustomerNote(CheckoutOrderDto dto)
    {
        var meta = $"[Nguồn: {NormalizeOrderSource(dto.Source)} | Loại: {NormalizeOrderIntent(dto.Intent)}]";
        var session = string.IsNullOrWhiteSpace(dto.CheckoutSessionId) ? string.Empty : $" [Session: {dto.CheckoutSessionId.Trim()}]";
        return $"{meta}{session} {dto.Customer.Note.Trim()}".Trim();
    }
}
