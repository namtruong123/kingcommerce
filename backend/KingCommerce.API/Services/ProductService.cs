using KingCommerce.API.DTOs.Product;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;
using Microsoft.Extensions.Caching.Memory;

namespace KingCommerce.API.Services;

public class ProductService : IProductService
{
    private readonly IProductRepository _repository;
    private readonly IMemoryCache _cache;

    public ProductService(IProductRepository repository, IMemoryCache cache)
    {
        _repository = repository;
        _cache = cache;
    }

    public async Task<List<ProductResponseDto>> GetAllAsync()
    {
        var products = await _repository.GetAllAsync();
        return products.Select(MapToResponse).ToList();
    }

    public async Task<ProductResponseDto?> GetByIdAsync(Guid id)
    {
        var product = await _repository.GetByIdAsync(id);
        return product is null ? null : MapToResponse(product);
    }

    public async Task<ProductResponseDto> CreateAsync(CreateProductDto dto)
    {
        var product = new Product
        {
            Name = dto.Name,
            Price = dto.Price,
            OriginalPrice = dto.OriginalPrice,
            ProductCode = dto.ProductCode.Trim(),
            Specs = dto.Specs,
            Rating = dto.Rating,
            ReviewCount = dto.ReviewCount,
            SoldCount = dto.SoldCount,
            Badge = dto.Badge,
            Status = dto.Status,
            Stock = dto.Stock,
            Thumbnail = dto.Thumbnail,
            Description = dto.Description,
            Slug = CreateSlug(dto.Name),
            CategoryId = dto.CategoryId,
            BrandId = dto.BrandId
        };

        var created = await _repository.CreateAsync(product);
        return MapToResponse(created);
    }

    public async Task<PagedResult<ProductResponseDto>> SearchAsync(ProductQueryParams query)
    {
        var result = await _repository.SearchAsync(query);
        var items = result.Items.Select(MapToResponse).ToList();
        return PagedResult<ProductResponseDto>.Create(items, result.TotalItems, result.Page, result.PageSize);
    }

    public async Task<List<ProductResponseDto>> GetFeaturedAsync(int limit)
    {
        limit = Math.Clamp(limit <= 0 ? 12 : limit, 1, 24);
        var cacheKey = $"public:products:featured:{limit}";
        if (_cache.TryGetValue(cacheKey, out List<ProductResponseDto>? cached) && cached is not null)
            return cached;

        var products = await _repository.GetFeaturedAsync(limit);
        var result = products.Select(MapToResponse).Where(IsPublicProduct).ToList();
        _cache.Set(cacheKey, result, TimeSpan.FromMinutes(2));
        return result;
    }

    public async Task<ProductResponseDto?> GetBySlugAsync(string slug)
    {
        var product = await _repository.GetBySlugAsync(slug);
        return product is null ? null : MapToResponse(product);
    }

    public async Task<HomepageProductsDto> GetHomepageAsync()
    {
        const string cacheKey = "public:products:homepage:v2";
        if (_cache.TryGetValue(cacheKey, out HomepageProductsDto? cached) && cached is not null)
            return cached;

        async Task<List<ProductResponseDto>> TakeGroup(params string[] categorySlugs)
        {
            var items = new List<ProductResponseDto>();
            foreach (var slug in categorySlugs)
            {
                var page = await SearchAsync(new ProductQueryParams
                {
                    Category = slug,
                    Page = 1,
                    PageSize = 10,
                    SortBy = "popularity"
                });

                items.AddRange(page.Items);
                if (items.Count >= 10)
                    break;
            }

            return items
                .GroupBy(x => x.Id)
                .Select(x => x.First())
                .OrderByDescending(x => x.Stock > 0)
                .ThenByDescending(x => x.SoldCount)
                .ThenByDescending(x => x.Rating)
                .Take(10)
                .ToList();
        }

        var keyboard = await TakeGroup("ban-phim", "ban-phim-co-day", "ban-phim-khong-day", "ban-phim-bluetooth", "ban-phim-dual-mode");
        var mouse = await TakeGroup("chuot", "chuot-co-day", "chuot-khong-day", "chuot-bluetooth");
        var combo = await TakeGroup("combo", "combo-ban-phim-chuot");
        var mousePad = await TakeGroup("lot-chuot");
        var cable = await TakeGroup("cap", "cap-hdmi", "cap-vga", "cap-displayport", "cap-dvi", "cap-type-c", "cap-usb", "cap-usb-2-0", "cap-usb-3-0", "cap-mang-lan", "cap-mang-cat5", "cap-mang-cat6");
        var converter = await TakeGroup("bo-chuyen", "hub", "dock", "bo-chuyen-doi", "hub-kvm", "hub-usb", "hub-type-c", "bo-chuyen-hdmi", "bo-chuyen-vga", "bo-chuyen-displayport");

        var result = new HomepageProductsDto
        {
            KeyboardMouse = new HomepageProductGroupDto
            {
                Tabs = new List<string> { "ban-phim", "chuot", "combo", "lot-chuot" },
                Products = new Dictionary<string, List<ProductResponseDto>>
                {
                    ["ban-phim"] = keyboard,
                    ["chuot"] = mouse,
                    ["combo"] = combo,
                    ["lot-chuot"] = mousePad
                }
            },
            CableConverter = new HomepageProductGroupDto
            {
                Tabs = new List<string> { "cap", "bo-chuyen" },
                Products = new Dictionary<string, List<ProductResponseDto>>
                {
                    ["cap"] = cable,
                    ["bo-chuyen"] = converter
                }
            },
            FeaturedBrands = keyboard.Concat(mouse).Concat(cable).Concat(converter)
                .Where(x => !string.IsNullOrWhiteSpace(x.BrandId.ToString()) && !string.IsNullOrWhiteSpace(x.BrandSlug))
                .GroupBy(x => x.BrandSlug)
                .Select(x => x.First())
                .OrderBy(x => x.Brand)
                .Take(8)
                .Select(x => new KingCommerce.API.DTOs.Catalog.BrandDto
                {
                    Id = x.BrandId,
                    Name = x.Brand,
                    Slug = x.BrandSlug,
                    Logo = string.Empty
                })
                .ToList(),
            BrandShowcase = new List<BrandShowcaseDto>
            {
                new() { Name = "UNITEK", Slug = "unitek", Image = "/images/brand/unitek.svg" },
                new() { Name = "MT-VIKI", Slug = "mt-viki", Image = "/images/brand/mt-viki.svg" },
                new() { Name = "M-PARD", Slug = "m-pard", Image = "/images/brand/mpard.svg" },
                new() { Name = "KINGMASTER", Slug = "kingmaster", Image = "/images/brand/kingmaster.svg" }
            }
        };

        _cache.Set(cacheKey, result, TimeSpan.FromMinutes(2));
        return result;
    }

    private static List<ProductResponseDto> TakeByCategorySlugs(IEnumerable<ProductResponseDto> products, params string[] categorySlugs)
    {
        var allowedSlugs = categorySlugs.ToHashSet(StringComparer.OrdinalIgnoreCase);
        return products
            .Where(x => allowedSlugs.Contains(x.CategorySlug))
            .OrderByDescending(x => x.SoldCount)
            .ThenByDescending(x => x.Rating)
            .ThenByDescending(x => x.Stock)
            .Take(10)
            .ToList();
    }

    private static ProductResponseDto MapToResponse(Product product)
    {
        var defaultVariant = product.ProductVariants
            .OrderByDescending(x => x.IsDefault)
            .ThenByDescending(x => x.Stock > 0)
            .FirstOrDefault();
        var price = defaultVariant?.Price ?? product.Price;
        var originalPrice = defaultVariant?.OriginalPrice ?? product.OriginalPrice;
        var stock = defaultVariant?.Stock ?? product.Stock;
        var image = FirstNonEmpty(defaultVariant?.Image, product.Thumbnail, product.ProductImages.OrderByDescending(x => x.IsMain).ThenBy(x => x.CreatedAt).Select(x => x.ImageUrl).FirstOrDefault());
        var isSale = originalPrice.HasValue && originalPrice > price;
        var discountPercent = isSale
            ? (int)Math.Round((originalPrice!.Value - price) / originalPrice.Value * 100)
            : 0;

        return new ProductResponseDto
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            ProductCode = defaultVariant?.Sku ?? product.ProductCode,
            Brand = product.Brand?.Name ?? string.Empty,
            BrandSlug = product.Brand?.Slug ?? string.Empty,
            BrandId = product.BrandId,
            Category = GetDisplayCategory(product.Category?.Slug, product.Category?.Name),
            CategorySlug = product.Category?.Slug ?? string.Empty,
            CategoryId = product.CategoryId,
            Specs = BuildCompactSpecs(product),
            ShortDescription = product.ShortDescription,
            Description = product.Description,
            OverviewHtml = product.OverviewHtml,
            OverviewJson = product.OverviewJson,
            Image = image,
            Price = price,
            OriginalPrice = originalPrice,
            Rating = product.Rating,
            ReviewCount = product.ReviewCount,
            SoldCount = product.SoldCount,
            Badge = product.Badge,
            IsSale = isSale,
            DiscountPercent = discountPercent,
            Stock = stock,
            Status = product.Status,
            Thumbnail = image,
            GalleryImages = product.ProductImages
                .OrderByDescending(x => x.IsMain)
                .ThenBy(x => x.CreatedAt)
                .Select(x => x.ImageUrl)
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList(),
            Specifications = product.Specifications.Select(s => new ProductSpecificationResponseDto
            {
                GroupName = s.GroupName,
                Name = s.Name,
                Value = s.Value
            }).ToList(),
            Options = product.ProductOptions.Select(o => new ProductOptionResponseDto
            {
                Id = o.Id,
                Name = o.Name,
                DisplayName = o.DisplayName,
                Values = o.Values.Select(v => new ProductOptionValueResponseDto
                {
                    Id = v.Id,
                    Value = v.Value,
                    DisplayValue = v.DisplayValue,
                    ColorCode = v.ColorCode
                }).ToList()
            }).ToList(),
            Variants = product.ProductVariants.Select(v => new ProductVariantResponseDto
            {
                Id = v.Id,
                Sku = v.Sku,
                Name = v.Name,
                Price = v.Price,
                OriginalPrice = v.OriginalPrice,
                Stock = v.Stock,
                Image = v.Image,
                IsDefault = v.IsDefault,
                OptionValues = v.VariantOptionValues.Select(vov => vov.ProductOptionValue.Value).ToList()
            }).ToList()
        };
    }

    private static string BuildCompactSpecs(Product product)
    {
        var specs = product.Specifications
            .Where(x => !IsLowValueSpecName(x.Name) && !string.IsNullOrWhiteSpace(x.Value))
            .Select(x => $"{CleanSpecName(x.Name)}: {CleanSpecValue(x.Value)}")
            .Where(x => x.Length > 3)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(3)
            .ToList();

        if (specs.Count > 0)
            return string.Join(" | ", specs);

        return FirstNonEmpty(product.Specs, product.ShortDescription);
    }

    private static bool IsLowValueSpecName(string? value)
    {
        var normalized = (value ?? string.Empty).Trim().ToLowerInvariant();
        return normalized is "mã" or "ma" or "mã sản phẩm" or "ma san pham" or "sku" or "model" or "tên sản phẩm" or "ten san pham";
    }

    private static string CleanSpecName(string value)
    {
        return (value ?? string.Empty)
            .Replace("THÔNG SỐ KỸ THUẬT", "", StringComparison.OrdinalIgnoreCase)
            .Replace("Thông số kỹ thuật", "", StringComparison.OrdinalIgnoreCase)
            .Trim(' ', ':', '|', '-');
    }

    private static string CleanSpecValue(string value)
    {
        return (value ?? string.Empty)
            .Replace('\n', ' ')
            .Replace('\r', ' ')
            .Trim();
    }

    private static bool IsPublicProduct(ProductResponseDto product)
    {
        return string.Equals(product.Status, "active", StringComparison.OrdinalIgnoreCase);
    }

    private static string CreateSlug(string value)
    {
        return value
            .Trim()
            .ToLowerInvariant()
            .Replace(" ", "-")
            .Replace("/", "-");
    }

    private static string GetDisplayCategory(string? categorySlug, string? categoryName)
    {
        return categorySlug switch
        {
            "cap" => "Cáp & dây kết nối",
            "bo-chuyen" => "Hub, Dock & Bộ chuyển đổi",
            "ban-phim-chuot-gaming" => "Bàn phím, Chuột & Gaming",
            _ => categoryName ?? string.Empty
        };
    }

    private static string FirstNonEmpty(params string?[] values)
    {
        return values.FirstOrDefault(value => !string.IsNullOrWhiteSpace(value)) ?? string.Empty;
    }
}
