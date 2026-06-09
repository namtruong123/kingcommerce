using KingCommerce.API.DTOs.Voucher;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using KingCommerce.API.Interfaces;

namespace KingCommerce.API.Services;

public class VoucherService
{
    private readonly IVoucherRepository _voucherRepository;

    public VoucherService(IVoucherRepository voucherRepository)
    {
        _voucherRepository = voucherRepository;
    }

    public async Task<VoucherDto?> GetByIdAsync(Guid id)
    {
        var voucher = await _voucherRepository.GetByIdAsync(id);
        return voucher != null ? MapToDto(voucher) : null;
    }

    public async Task<VoucherDto?> GetByCodeAsync(string code)
    {
        var voucher = await _voucherRepository.GetByCodeAsync(code);
        return voucher != null ? MapToDto(voucher) : null;
    }

    public async Task<List<VoucherDto>> GetActiveVouchersAsync()
    {
        var vouchers = await _voucherRepository.GetActiveVouchersAsync();
        return vouchers.Select(MapToDto).ToList();
    }

    public async Task<List<VoucherDto>> GetAllAsync()
    {
        var vouchers = await _voucherRepository.GetAllAsync();
        return vouchers.Select(MapToDto).ToList();
    }

    public async Task<VoucherDto> CreateAsync(CreateVoucherDto dto)
    {
        if (await _voucherRepository.GetByCodeAsync(dto.Code) != null)
            throw new InvalidOperationException($"Voucher code {dto.Code} already exists");

        var voucher = new Voucher
        {
            Code = dto.Code,
            DiscountValue = dto.DiscountValue,
            Type = dto.Type,
            MaxDiscountAmount = dto.MaxDiscountAmount,
            MinOrderAmount = dto.MinOrderAmount,
            UsageLimit = dto.UsageLimit,
            UsedCount = 0,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            IsActive = dto.IsActive,
            ApplicableCategoryIds = SerializeIds(dto.ApplicableCategoryIds),
            ApplicableProductIds = SerializeIds(dto.ApplicableProductIds),
            ApplicableBrandIds = SerializeIds(dto.ApplicableBrandIds),
            ApplicableVariantIds = SerializeIds(dto.ApplicableVariantIds),
            PromotionMode = NormalizePromotionMode(dto.PromotionMode),
            ComboProductIds = SerializeIds(dto.ComboProductIds),
            ComboPrice = dto.ComboPrice,
            BuyQuantity = Math.Max(0, dto.BuyQuantity),
            GetQuantity = Math.Max(0, dto.GetQuantity),
            GiftProductIds = SerializeIds(dto.GiftProductIds)
        };

        var created = await _voucherRepository.CreateAsync(voucher);
        return MapToDto(created);
    }

    public async Task<VoucherDto> UpdateAsync(Guid id, CreateVoucherDto dto)
    {
        var voucher = await _voucherRepository.GetByIdAsync(id);
        if (voucher == null)
            throw new KeyNotFoundException($"Voucher with id {id} not found");

        // Check if code changed and if new code exists
        if (voucher.Code != dto.Code &&
            await _voucherRepository.GetByCodeAsync(dto.Code) != null)
            throw new InvalidOperationException($"Voucher code {dto.Code} already exists");

        voucher.Code = dto.Code;
        voucher.DiscountValue = dto.DiscountValue;
        voucher.Type = dto.Type;
        voucher.MaxDiscountAmount = dto.MaxDiscountAmount;
        voucher.MinOrderAmount = dto.MinOrderAmount;
        voucher.UsageLimit = dto.UsageLimit;
        voucher.StartDate = dto.StartDate;
        voucher.EndDate = dto.EndDate;
        voucher.IsActive = dto.IsActive;
        voucher.ApplicableCategoryIds = SerializeIds(dto.ApplicableCategoryIds);
        voucher.ApplicableProductIds = SerializeIds(dto.ApplicableProductIds);
        voucher.ApplicableBrandIds = SerializeIds(dto.ApplicableBrandIds);
        voucher.ApplicableVariantIds = SerializeIds(dto.ApplicableVariantIds);
        voucher.PromotionMode = NormalizePromotionMode(dto.PromotionMode);
        voucher.ComboProductIds = SerializeIds(dto.ComboProductIds);
        voucher.ComboPrice = dto.ComboPrice;
        voucher.BuyQuantity = Math.Max(0, dto.BuyQuantity);
        voucher.GetQuantity = Math.Max(0, dto.GetQuantity);
        voucher.GiftProductIds = SerializeIds(dto.GiftProductIds);

        var updated = await _voucherRepository.UpdateAsync(voucher);
        return MapToDto(updated);
    }

    public async Task DeleteAsync(Guid id)
    {
        var voucher = await _voucherRepository.GetByIdAsync(id);
        if (voucher == null)
            throw new KeyNotFoundException($"Voucher with id {id} not found");

        voucher.IsDeleted = true;
        voucher.IsActive = false;
        voucher.UpdatedAt = DateTime.UtcNow;
        await _voucherRepository.UpdateAsync(voucher);
    }

    public async Task ValidateVoucherAsync(string code, decimal orderAmount)
    {
        var voucher = await _voucherRepository.GetByCodeAsync(code);
        if (voucher == null)
            throw new KeyNotFoundException("Voucher not found");

        if (!voucher.IsActive)
            throw new InvalidOperationException("Voucher is not active");

        var now = DateTime.UtcNow;
        if (now < voucher.StartDate || now > voucher.EndDate)
            throw new InvalidOperationException("Voucher is expired or not yet valid");

        if (voucher.UsedCount >= voucher.UsageLimit)
            throw new InvalidOperationException("Voucher usage limit exceeded");

        if (orderAmount < voucher.MinOrderAmount)
            throw new InvalidOperationException(
                $"Order amount must be at least {voucher.MinOrderAmount}");
    }

    public async Task<VoucherValidationResultDto> ValidateVoucherAsync(ValidateVoucherDto dto)
    {
        var voucher = await _voucherRepository.GetByCodeAsync(dto.Code.Trim().ToUpperInvariant());
        if (voucher == null)
            throw new KeyNotFoundException("Voucher not found");

        ValidateVoucherBase(voucher, dto.OrderAmount);
        var discountAmount = CalculateDiscountForItems(voucher, dto.Items);
        if (discountAmount <= 0)
            throw new InvalidOperationException("Voucher does not apply to selected products");
        return new VoucherValidationResultDto
        {
            IsValid = true,
            Code = voucher.Code,
            DiscountAmount = discountAmount,
            Message = "Voucher is valid"
        };
    }

    public static decimal CalculateDiscountForVoucher(Voucher voucher, List<ValidateVoucherItemDto> items, decimal orderAmount)
    {
        ValidateVoucherBase(voucher, orderAmount);
        return CalculateDiscountForItems(voucher, items);
    }

    private static VoucherDto MapToDto(Voucher voucher)
    {
        return new VoucherDto
        {
            Id = voucher.Id,
            Code = voucher.Code,
            DiscountValue = voucher.DiscountValue,
            Type = voucher.Type,
            MaxDiscountAmount = voucher.MaxDiscountAmount,
            MinOrderAmount = voucher.MinOrderAmount,
            UsageLimit = voucher.UsageLimit,
            UsedCount = voucher.UsedCount,
            StartDate = voucher.StartDate,
            EndDate = voucher.EndDate,
            IsActive = voucher.IsActive,
            ApplicableCategoryIds = DeserializeIds(voucher.ApplicableCategoryIds),
            ApplicableProductIds = DeserializeIds(voucher.ApplicableProductIds),
            ApplicableBrandIds = DeserializeIds(voucher.ApplicableBrandIds),
            ApplicableVariantIds = DeserializeIds(voucher.ApplicableVariantIds),
            PromotionMode = voucher.PromotionMode,
            ComboProductIds = DeserializeIds(voucher.ComboProductIds),
            ComboPrice = voucher.ComboPrice,
            BuyQuantity = voucher.BuyQuantity,
            GetQuantity = voucher.GetQuantity,
            GiftProductIds = DeserializeIds(voucher.GiftProductIds)
        };
    }

    private static void ValidateVoucherBase(Voucher voucher, decimal orderAmount)
    {
        if (!voucher.IsActive)
            throw new InvalidOperationException("Voucher is not active");

        var now = DateTime.UtcNow;
        if (now < voucher.StartDate || now > voucher.EndDate)
            throw new InvalidOperationException("Voucher is expired or not yet valid");

        if (voucher.UsageLimit > 0 && voucher.UsedCount >= voucher.UsageLimit)
            throw new InvalidOperationException("Voucher usage limit exceeded");

        if (voucher.MinOrderAmount.HasValue && orderAmount < voucher.MinOrderAmount.Value)
            throw new InvalidOperationException($"Order amount must be at least {voucher.MinOrderAmount.Value}");
    }

    private static decimal GetDiscountBase(Voucher voucher, List<ValidateVoucherItemDto> items)
    {
        var productIds = DeserializeIds(voucher.ApplicableProductIds).ToHashSet();
        var categoryIds = DeserializeIds(voucher.ApplicableCategoryIds).ToHashSet();
        var brandIds = DeserializeIds(voucher.ApplicableBrandIds).ToHashSet();
        var variantIds = DeserializeIds(voucher.ApplicableVariantIds).ToHashSet();

        if (productIds.Count == 0 && categoryIds.Count == 0 && brandIds.Count == 0 && variantIds.Count == 0)
            return items.Sum(item => item.Price * item.Quantity);

        return items
            .Where(item =>
                productIds.Contains(item.ProductId) ||
                (item.ProductVariantId.HasValue && variantIds.Contains(item.ProductVariantId.Value)) ||
                (item.CategoryId.HasValue && categoryIds.Contains(item.CategoryId.Value)) ||
                (item.BrandId.HasValue && brandIds.Contains(item.BrandId.Value)))
            .Sum(item => item.Price * item.Quantity);
    }

    private static decimal CalculateDiscount(Voucher voucher, decimal discountBase)
    {
        if (discountBase <= 0) return 0;

        var discountAmount = voucher.Type == VoucherType.Percentage
            ? discountBase * voucher.DiscountValue / 100
            : voucher.Type == VoucherType.FreeShipping
                ? 0
                : voucher.DiscountValue;

        if (voucher.MaxDiscountAmount.HasValue && discountAmount > voucher.MaxDiscountAmount.Value)
            discountAmount = voucher.MaxDiscountAmount.Value;

        return Math.Round(discountAmount, 0);
    }

    private static decimal CalculateDiscountForItems(Voucher voucher, List<ValidateVoucherItemDto> items)
    {
        return NormalizePromotionMode(voucher.PromotionMode) switch
        {
            "combo" => CalculateComboDiscount(voucher, items),
            "buy_x_get_y" => CalculateBuyXGetYDiscount(voucher, items),
            "gift" => CalculateGiftDiscount(voucher, items),
            _ => CalculateDiscount(voucher, GetDiscountBase(voucher, items))
        };
    }

    private static decimal CalculateComboDiscount(Voucher voucher, List<ValidateVoucherItemDto> items)
    {
        var comboProductIds = DeserializeIds(voucher.ComboProductIds).ToHashSet();
        if (comboProductIds.Count < 2 || !voucher.ComboPrice.HasValue || voucher.ComboPrice <= 0)
            return 0;

        var setCount = comboProductIds
            .Select(productId => items.Where(item => item.ProductId == productId).Sum(item => item.Quantity))
            .DefaultIfEmpty(0)
            .Min();

        if (setCount <= 0)
            return 0;

        var comboBase = comboProductIds.Sum(productId =>
        {
            var item = items.FirstOrDefault(x => x.ProductId == productId);
            return item?.Price ?? 0;
        }) * setCount;

        return Math.Round(Math.Max(comboBase - voucher.ComboPrice.Value * setCount, 0), 0);
    }

    private static decimal CalculateBuyXGetYDiscount(Voucher voucher, List<ValidateVoucherItemDto> items)
    {
        if (voucher.BuyQuantity <= 0 || voucher.GetQuantity <= 0)
            return 0;

        var units = ExpandEligibleUnits(voucher, items);
        var groupSize = voucher.BuyQuantity + voucher.GetQuantity;
        var freeUnits = units.Count / groupSize * voucher.GetQuantity;

        return freeUnits <= 0
            ? 0
            : Math.Round(units.OrderBy(price => price).Take(freeUnits).Sum(), 0);
    }

    private static decimal CalculateGiftDiscount(Voucher voucher, List<ValidateVoucherItemDto> items)
    {
        var giftProductIds = DeserializeIds(voucher.GiftProductIds).ToHashSet();
        if (giftProductIds.Count == 0 || GetDiscountBase(voucher, items) <= 0)
            return 0;

        return Math.Round(items
            .Where(item => giftProductIds.Contains(item.ProductId))
            .Sum(item => item.Price * item.Quantity), 0);
    }

    private static List<decimal> ExpandEligibleUnits(Voucher voucher, List<ValidateVoucherItemDto> items)
    {
        var productIds = DeserializeIds(voucher.ApplicableProductIds).ToHashSet();
        var categoryIds = DeserializeIds(voucher.ApplicableCategoryIds).ToHashSet();
        var brandIds = DeserializeIds(voucher.ApplicableBrandIds).ToHashSet();
        var variantIds = DeserializeIds(voucher.ApplicableVariantIds).ToHashSet();
        var hasScope = productIds.Count > 0 || categoryIds.Count > 0 || brandIds.Count > 0 || variantIds.Count > 0;

        return items
            .Where(item => !hasScope ||
                productIds.Contains(item.ProductId) ||
                (item.ProductVariantId.HasValue && variantIds.Contains(item.ProductVariantId.Value)) ||
                (item.CategoryId.HasValue && categoryIds.Contains(item.CategoryId.Value)) ||
                (item.BrandId.HasValue && brandIds.Contains(item.BrandId.Value)))
            .SelectMany(item => Enumerable.Repeat(item.Price, Math.Max(0, item.Quantity)))
            .OrderByDescending(price => price)
            .ToList();
    }

    private static string SerializeIds(IEnumerable<Guid> ids)
    {
        return string.Join(",", ids.Where(id => id != Guid.Empty).Distinct());
    }

    private static List<Guid> DeserializeIds(string value)
    {
        if (string.IsNullOrWhiteSpace(value)) return new List<Guid>();

        return value
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(item => Guid.TryParse(item, out var id) ? id : Guid.Empty)
            .Where(id => id != Guid.Empty)
            .ToList();
    }

    private static string NormalizePromotionMode(string? mode)
    {
        var normalized = (mode ?? "discount").Trim().ToLowerInvariant();
        return normalized is "combo" or "buy_x_get_y" or "gift" ? normalized : "discount";
    }
}
