using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Repositories;

public class ProductRepository : IProductRepository
{
    private readonly ApplicationDbContext _context;

    public ProductRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<Product>> GetAllAsync()
    {
        return await _context.Products
            .Include(p => p.Category)
            .Include(p => p.Brand)
            .Include(p => p.ProductImages)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<Product?> GetByIdAsync(Guid id)
    {
        return await _context.Products
            .Include(p => p.Category)
            .Include(p => p.Brand)
            .Include(p => p.ProductImages)
            .Include(p => p.ProductVariants)
                .ThenInclude(v => v.VariantOptionValues)
                    .ThenInclude(vov => vov.ProductOptionValue)
            .Include(p => p.ProductOptions)
                .ThenInclude(o => o.Values)
            .Include(p => p.Specifications)
            .FirstOrDefaultAsync(x => x.Id == id);
    }

    public async Task<Product?> GetBySlugAsync(string slug)
    {
        return await _context.Products
            .Include(p => p.Category)
            .Include(p => p.Brand)
            .Include(p => p.ProductImages)
            .Include(p => p.ProductVariants)
                .ThenInclude(v => v.VariantOptionValues)
                    .ThenInclude(vov => vov.ProductOptionValue)
            .Include(p => p.ProductOptions)
                .ThenInclude(o => o.Values)
            .Include(p => p.Specifications)
            .AsNoTracking()
            .Where(x => x.Slug == slug)
            .OrderByDescending(x => x.CreatedAt)
            .FirstOrDefaultAsync();
    }

    public async Task<Product> CreateAsync(Product product)
    {
        await _context.Products.AddAsync(product);

        await _context.SaveChangesAsync();

        return product;
    }

    public async Task<Product> UpdateAsync(Product product)
    {
        _context.Products.Update(product);
        await _context.SaveChangesAsync();
        return product;
    }

    public async Task<PagedResult<Product>> SearchAsync(ProductQueryParams query)
    {
        query.Validate();

        var baseQuery = _context.Products
            .Include(p => p.Category)
            .Include(p => p.Brand)
            .Include(p => p.ProductImages)
            .Include(p => p.Specifications)
            .Include(p => p.ProductVariants)
            .AsNoTracking()
            .Where(p => p.Status == "active");

        // Apply category filter
        if (query.CategoryId.HasValue)
        {
            baseQuery = baseQuery.Where(p => p.CategoryId == query.CategoryId);
        }

        if (!string.IsNullOrWhiteSpace(query.Category))
        {
            var categorySlug = query.Category.ToLower();
            var categoryIds = await GetCategoryAndDescendantIdsAsync(categorySlug);
            baseQuery = categoryIds.Count > 0
                ? baseQuery.Where(p => categoryIds.Contains(p.CategoryId))
                : baseQuery.Where(p => p.Category.Slug == categorySlug);
        }

        // Apply brand filter
        if (query.BrandId.HasValue)
        {
            baseQuery = baseQuery.Where(p => p.BrandId == query.BrandId);
        }

        if (!string.IsNullOrWhiteSpace(query.Brand))
        {
            var brandSlug = query.Brand.ToLower();
            baseQuery = baseQuery.Where(p => p.Brand.Slug == brandSlug);
        }

        if (query.MinRating.HasValue)
        {
            baseQuery = baseQuery.Where(p => p.Rating.HasValue && p.Rating >= query.MinRating);
        }

        // Apply price range filter
        if (query.MinPrice.HasValue)
        {
            baseQuery = baseQuery.Where(p => p.Price >= query.MinPrice);
        }

        if (query.MaxPrice.HasValue)
        {
            baseQuery = baseQuery.Where(p => p.Price <= query.MaxPrice);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var searchQuery = ProductSearchHelper.CreateQuery(query.Search);
            var keyword = query.Search.Trim();
            var normalizedKeyword = searchQuery.Normalized;
            var candidateQuery = baseQuery.Where(p =>
                p.Name.Contains(keyword) ||
                p.ProductCode.Contains(keyword) ||
                p.Brand.Name.Contains(keyword) ||
                p.Category.Name.Contains(keyword) ||
                p.Category.Slug.Contains(normalizedKeyword) ||
                p.Specs.Contains(keyword) ||
                p.ShortDescription.Contains(keyword) ||
                p.Description.Contains(keyword) ||
                p.Specifications.Any(s => s.Name.Contains(keyword) || s.Value.Contains(keyword)));

            var candidates = await candidateQuery
                .OrderByDescending(p => p.Stock > 0)
                .ThenByDescending(p => p.SoldCount)
                .ThenByDescending(p => p.Rating)
                .Take(300)
                .ToListAsync();

            if (candidates.Count == 0)
            {
                candidates = await baseQuery
                    .OrderByDescending(p => p.Stock > 0)
                    .ThenByDescending(p => p.SoldCount)
                    .ThenByDescending(p => p.Rating)
                    .Take(300)
                    .ToListAsync();
            }

            var matchedProducts = candidates
                .Select(product => new
                {
                    Product = product,
                    Score = ProductSearchHelper.ScoreProduct(product, searchQuery)
                })
                .Where(x => x.Score >= 70 || ProductSearchHelper.IsMatch(x.Product, searchQuery))
                .OrderByDescending(x => x.Score)
                .ThenByDescending(x => x.Product.Stock)
                .ThenByDescending(x => x.Product.SoldCount)
                .ThenByDescending(x => x.Product.Rating)
                .Select(x => x.Product)
                .ToList();

            var totalMatched = matchedProducts.Count;
            var pagedMatched = matchedProducts
                .Skip((query.Page - 1) * query.PageSize)
                .Take(query.PageSize)
                .ToList();

            return PagedResult<Product>.Create(pagedMatched, totalMatched, query.Page, query.PageSize);
        }

        // Get total count before pagination
        var totalItems = await baseQuery.CountAsync();

        // Apply sorting
        baseQuery = query.SortBy switch
        {
            "price_asc" => baseQuery.OrderBy(p => p.Price),
            "price_desc" => baseQuery.OrderByDescending(p => p.Price),
            "rating" => baseQuery.OrderByDescending(p => p.Rating),
            "popularity" => baseQuery.OrderByDescending(p => p.SoldCount),
            "name_desc" => baseQuery.OrderByDescending(p => p.Name),
            "newest" => baseQuery.OrderByDescending(p => p.CreatedAt),
            _ => baseQuery.OrderBy(p => p.Name)
        };

        // Apply pagination
        var items = await baseQuery
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return PagedResult<Product>.Create(items, totalItems, query.Page, query.PageSize);
    }

    public async Task<List<Product>> GetFeaturedAsync(int limit)
    {
        return await _context.Products
            .Include(p => p.Category)
            .Include(p => p.Brand)
            .Include(p => p.ProductImages)
            .AsNoTracking()
            .OrderByDescending(p => p.SoldCount)
            .ThenByDescending(p => p.Rating)
            .Take(limit)
            .ToListAsync();
    }

    private async Task<List<Guid>> GetCategoryAndDescendantIdsAsync(string categorySlug)
    {
        var normalizedSlug = NormalizeSlug(categorySlug);
        var categories = await _context.Categories
            .AsNoTracking()
            .Select(x => new { x.Id, x.Slug, x.ParentId })
            .ToListAsync();

        var seedSlugs = GetRelatedCategorySlugs(normalizedSlug);
        var roots = categories
            .Where(x => seedSlugs.Contains(NormalizeSlug(x.Slug)))
            .ToList();

        if (roots.Count == 0)
            return new List<Guid>();

        var ids = roots.Select(x => x.Id).ToHashSet();
        var queue = new Queue<Guid>(ids);

        while (queue.Count > 0)
        {
            var parentId = queue.Dequeue();
            var children = categories.Where(x => x.ParentId == parentId).ToList();

            foreach (var child in children)
            {
                if (ids.Add(child.Id))
                    queue.Enqueue(child.Id);
            }
        }

        return ids.ToList();
    }

    private static HashSet<string> GetRelatedCategorySlugs(string categorySlug)
    {
        var groups = new Dictionary<string, string[]>
        {
            ["chuot"] = new[] { "chuot", "chuot-co-day", "chuot-khong-day", "chuot-bluetooth" },
            ["ban-phim-chuot-gaming"] = new[] { "ban-phim-chuot-gaming", "ban-phim", "ban-phim-co-day", "ban-phim-khong-day", "ban-phim-bluetooth", "ban-phim-dual-mode", "chuot", "chuot-co-day", "chuot-khong-day", "chuot-bluetooth", "combo-ban-phim-chuot", "lot-chuot", "tai-nghe-gaming", "tay-cam-choi-game", "ghe-gaming" },
            ["ban-phim"] = new[] { "ban-phim", "ban-phim-co-day", "ban-phim-khong-day", "ban-phim-bluetooth", "ban-phim-dual-mode" },
            ["combo"] = new[] { "combo", "combo-ban-phim-chuot" },
            ["lot-chuot"] = new[] { "lot-chuot" },
            ["tai-nghe-gaming"] = new[] { "tai-nghe-gaming" },
            ["cap"] = new[] { "cap", "cap-hdmi", "cap-vga", "cap-displayport", "cap-dvi", "cap-type-c", "cap-usb", "cap-usb-2-0", "cap-usb-3-0", "cap-mang-lan", "cap-mang-cat5", "cap-mang-cat6", "cap-mang-cat7", "cap-mang-cat8", "cap-mang-bam-san", "cap-mang-cuon" },
            ["cap-mang-lan"] = new[] { "cap-mang-lan", "cap-mang-cat5", "cap-mang-cat6", "cap-mang-cat7", "cap-mang-cat8", "cap-mang-bam-san", "cap-mang-cuon" },
            ["bo-chuyen"] = new[] { "bo-chuyen", "hub", "dock", "bo-chuyen-doi", "hub-kvm", "hub-usb", "hub-type-c", "bo-chuyen-hdmi", "bo-chuyen-vga", "bo-chuyen-displayport" },
            ["box-ssd-hdd"] = new[] { "box-ssd-hdd", "box-hdd-ssd" },
            ["dau-doc-the"] = new[] { "dau-doc-the", "card-reader-usb-2-0", "card-reader-usb-3-0" }
        };

        return groups.TryGetValue(categorySlug, out var relatedSlugs)
            ? relatedSlugs.Select(NormalizeSlug).ToHashSet()
            : new HashSet<string> { categorySlug };
    }

    private static string NormalizeSlug(string value)
    {
        return value.Trim().ToLowerInvariant();
    }

}
