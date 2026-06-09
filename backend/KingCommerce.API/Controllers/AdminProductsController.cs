using KingCommerce.API.Data;
using KingCommerce.API.Auth.Authorization;
using KingCommerce.API.DTOs.Admin;
using KingCommerce.API.DTOs.Product;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using KingCommerce.API.Helpers;
using KingCommerce.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.IO.Compression;
using System.Security.Claims;
using System.Net;
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Xml.Linq;

using ProductUpsertDto = KingCommerce.API.DTOs.Product.ProductUpsertDto;

namespace KingCommerce.API.Controllers;

[ApiController]
[Authorize]
[Route("api/admin/products")]
public class AdminProductsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly AuditLogService _auditLogService;

    public AdminProductsController(ApplicationDbContext context, IHttpClientFactory httpClientFactory, AuditLogService auditLogService)
    {
        _context = context;
        _httpClientFactory = httpClientFactory;
        _auditLogService = auditLogService;
    }

    [HttpGet]
    [HasPermission("product.view")]
    public async Task<ActionResult<List<ProductResponseDto>>> GetAll()
    {
        var products = await ProductQuery()
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return products.Select(ToDto).ToList();
    }

    [HttpGet("search")]
    [HasPermission("product.view")]
    public async Task<ActionResult<AdminProductSearchResultDto>> SearchAdminProducts(
        [FromQuery] string? q = null,
        [FromQuery] bool includeHidden = true,
        [FromQuery] int limit = 50)
    {
        limit = Math.Clamp(limit, 1, 100);
        var searchQuery = ProductSearchHelper.CreateQuery(q);
        var products = await ProductQuery()
            .Where(x => includeHidden || x.Status == "active")
            .ToListAsync();

        var ranked = string.IsNullOrWhiteSpace(searchQuery.Normalized)
            ? products
                .OrderByDescending(x => x.CreatedAt)
                .Take(limit)
                .ToList()
            : products
                .Select(product => new
                {
                    Product = product,
                    Score = ProductSearchHelper.ScoreProduct(product, searchQuery, includeHidden)
                })
                .Where(x => x.Score >= 45 || ProductSearchHelper.IsMatch(x.Product, searchQuery))
                .OrderByDescending(x => x.Score)
                .ThenByDescending(x => x.Product.Stock)
                .ThenByDescending(x => x.Product.SoldCount)
                .Take(limit)
                .Select(x => x.Product)
                .ToList();

        if (!string.IsNullOrWhiteSpace(searchQuery.Normalized) && ranked.Count == 0)
        {
            await LogAdminSearchNoResultAsync(q!, searchQuery);
        }

        return Ok(new AdminProductSearchResultDto
        {
            Query = q?.Trim() ?? string.Empty,
            NormalizedQuery = searchQuery.Normalized,
            Total = ranked.Count,
            SuggestedKeywords = ProductSearchHelper.SuggestKeywords(searchQuery),
            Data = ranked.Select(ToDto).ToList()
        });
    }

    [HttpGet("search-logs")]
    [HasPermission("product.view")]
    public async Task<ActionResult<List<AdminProductSearchLogDto>>> GetSearchLogs([FromQuery] int limit = 80)
    {
        limit = Math.Clamp(limit, 1, 200);
        var logs = await _context.SearchQueryLogs
            .AsNoTracking()
            .Where(x => x.ResultCount == 0)
            .OrderByDescending(x => x.CreatedAt)
            .Take(600)
            .ToListAsync();

        return logs
            .GroupBy(x => new { x.Scope, x.NormalizedQuery })
            .Select(group =>
            {
                var latest = group.OrderByDescending(x => x.CreatedAt).First();
                return new AdminProductSearchLogDto
                {
                    Query = latest.Query,
                    NormalizedQuery = latest.NormalizedQuery,
                    Scope = latest.Scope,
                    Count = group.Count(),
                    LatestAt = latest.CreatedAt,
                    SuggestedKeywords = SplitSearchList(latest.SuggestedKeywords),
                    SuggestedProductIds = SplitSearchList(latest.SuggestedProductIds)
                };
            })
            .OrderByDescending(x => x.Count)
            .ThenByDescending(x => x.LatestAt)
            .Take(limit)
            .ToList();
    }

    [HttpPost("bulk-update")]
    [HasPermission("product.view")]
    public async Task<ActionResult<AdminProductBulkUpdateResultDto>> BulkUpdate(AdminProductBulkUpdateRequest request)
    {
        var ids = request.ProductIds.Where(id => id != Guid.Empty).Distinct().ToList();
        if (ids.Count == 0)
            return BadRequest("Vui lòng chọn sản phẩm cần cập nhật.");

        var touchesPrice = request.Price.HasValue || request.OriginalPrice.HasValue;
        var touchesStock = request.Stock.HasValue;
        var touchesProductData = !string.IsNullOrWhiteSpace(request.Status)
            || request.HasVat.HasValue
            || request.Badge is not null
            || request.CategoryId.HasValue
            || request.BrandId.HasValue;

        if (touchesPrice && !await CurrentUserHasPermissionAsync("product.price.update"))
            return Forbid();

        if (touchesStock && !await CurrentUserHasPermissionAsync("product.stock.update"))
            return Forbid();

        if (touchesProductData && !await CurrentUserHasPermissionAsync("product.update"))
            return Forbid();

        var products = await _context.Products
            .Include(x => x.ProductVariants)
            .Where(x => ids.Contains(x.Id))
            .ToListAsync();

        var result = new AdminProductBulkUpdateResultDto { Requested = ids.Count };
        foreach (var product in products)
        {
            var oldPrice = product.Price;
            var oldOriginalPrice = product.OriginalPrice;
            var oldStock = product.Stock;
            var oldBadge = product.Badge;

            if (request.Price.HasValue)
                product.Price = NormalizeExcelDecimal(request.Price.Value);

            if (request.OriginalPrice.HasValue)
                product.OriginalPrice = NormalizeExcelDecimal(request.OriginalPrice.Value);

            if (request.Stock.HasValue)
                product.Stock = Math.Max(0, request.Stock.Value);

            if (!string.IsNullOrWhiteSpace(request.Status))
                product.Status = NormalizeProductStatus(request.Status);

            if (request.HasVat.HasValue)
                product.Badge = request.HasVat.Value ? "Có VAT" : string.Empty;
            else if (request.Badge is not null)
                product.Badge = request.Badge.Trim();

            if (request.CategoryId.HasValue)
                product.CategoryId = request.CategoryId.Value;

            if (request.BrandId.HasValue)
                product.BrandId = request.BrandId.Value;

            if (request.Price.HasValue || request.OriginalPrice.HasValue)
            {
                _context.PriceChangeHistories.Add(new PriceChangeHistory
                {
                    ProductId = product.Id,
                    ProductName = product.Name,
                    Sku = product.ProductCode,
                    OldPrice = oldPrice,
                    NewPrice = product.Price,
                    OldOriginalPrice = oldOriginalPrice,
                    NewOriginalPrice = product.OriginalPrice,
                    OldBadge = oldBadge,
                    NewBadge = product.Badge,
                    DiscountPercent = product.OriginalPrice.HasValue && product.OriginalPrice > product.Price
                        ? Math.Round((product.OriginalPrice.Value - product.Price) / product.OriginalPrice.Value * 100, 2)
                        : 0,
                    Reason = request.Reason ?? "Bulk product update",
                    ChangedBy = User.Identity?.Name ?? "admin"
                });

                foreach (var variant in product.ProductVariants)
                {
                    if (request.Price.HasValue)
                        variant.Price = product.Price;
                    if (request.OriginalPrice.HasValue)
                        variant.OriginalPrice = product.OriginalPrice;
                }
            }

            if (request.Stock.HasValue && oldStock != product.Stock)
            {
                _context.InventoryTransactions.Add(new InventoryTransaction
                {
                    ProductId = product.Id,
                    Quantity = product.Stock - oldStock,
                    Type = InventoryTransactionType.Adjustment,
                    Note = $"Bulk stock update: {oldStock} -> {product.Stock}. {request.Reason}".Trim()
                });
            }

            product.UpdatedAt = DateTime.UtcNow;
            result.Updated++;
        }

        await _context.SaveChangesAsync();
        result.NotFound = ids.Count - products.Count;
        return Ok(result);
    }

    [HttpGet("quality-report")]
    [HasPermission("product.view")]
    public async Task<ActionResult<AdminProductQualityReportDto>> GetQualityReport()
    {
        var products = await ProductQuery().ToListAsync();
        var items = products.Select(BuildQualityItem).ToList();

        return Ok(new AdminProductQualityReportDto
        {
            Total = products.Count,
            NeedAttention = items.Count(x => x.HasIssue),
            AverageQualityScore = items.Count == 0 ? 100 : (int)Math.Round(items.Average(x => x.QualityScore)),
            IssueSummary = items
                .SelectMany(x => x.IssueCodes)
                .GroupBy(x => x)
                .Select(x => new AdminProductQualityIssueSummaryDto
                {
                    Code = x.Key,
                    Label = GetQualityIssueLabel(x.Key),
                    Count = x.Count()
                })
                .OrderByDescending(x => x.Count)
                .ThenBy(x => x.Label)
                .ToList(),
            Items = items.Where(x => x.HasIssue).OrderByDescending(x => x.Score).ThenBy(x => x.Name).ToList()
        });
    }

    [HttpPost("normalize-data")]
    [HasPermission("product.update")]
    public async Task<ActionResult<AdminProductDataNormalizeResultDto>> NormalizeProductData(AdminProductDataNormalizeRequest request)
    {
        var ids = (request.ProductIds ?? new List<Guid>()).Where(id => id != Guid.Empty).Distinct().ToList();
        var query = _context.Products
            .Include(x => x.Brand)
            .Include(x => x.Category)
            .Include(x => x.ProductImages)
            .Include(x => x.ProductVariants)
            .Include(x => x.ProductOptions).ThenInclude(o => o.Values)
            .Include(x => x.Specifications)
            .Where(x => !x.IsDeleted);

        if (ids.Count > 0)
            query = query.Where(x => ids.Contains(x.Id));

        var products = await query.ToListAsync();
        var categories = await _context.Categories.AsNoTracking().ToListAsync();
        var result = new AdminProductDataNormalizeResultDto
        {
            DryRun = request.DryRun,
            Requested = ids.Count > 0 ? ids.Count : products.Count
        };

        foreach (var product in products)
        {
            var item = NormalizeProductInMemory(product, categories, request);
            result.Items.Add(item);
            if (item.ChangedFields.Count > 0)
                result.Changed++;
            else
                result.Unchanged++;
        }

        result.NotFound = ids.Count > 0 ? Math.Max(0, ids.Count - products.Count) : 0;

        if (!request.DryRun && result.Changed > 0)
            await _context.SaveChangesAsync();

        return Ok(result);
    }

    [HttpPost("suggest-category")]
    [HasPermission("product.view")]
    public async Task<ActionResult<AdminProductCategorySuggestionDto>> SuggestCategory(AdminProductCategorySuggestionRequest request)
    {
        var slug = SuggestCategorySlug(request.Name, request.Specs, request.Description, string.Empty);
        var category = await _context.Categories.AsNoTracking().FirstOrDefaultAsync(x => x.Slug == slug);
        return Ok(new AdminProductCategorySuggestionDto
        {
            CategoryId = category?.Id,
            CategorySlug = slug,
            CategoryName = category?.Name ?? slug
        });
    }

    [HttpPost("normalize-codes")]
    [HasPermission("product.update")]
    public async Task<ActionResult<List<AdminProductCodeSuggestionDto>>> NormalizeCodes(AdminProductCodeSuggestionRequest request)
    {
        var products = await _context.Products
            .Include(x => x.ProductVariants)
            .Where(x => request.ProductIds.Contains(x.Id))
            .ToListAsync();

        var suggestions = products.Select(product =>
        {
            var baseCode = BuildProductCode(product);
            return new AdminProductCodeSuggestionDto
            {
                ProductId = product.Id,
                CurrentProductCode = product.ProductCode,
                SuggestedProductCode = baseCode,
                VariantSkus = product.ProductVariants
                    .OrderByDescending(x => x.IsDefault)
                    .Select((variant, index) => new AdminVariantSkuSuggestionDto
                    {
                        VariantId = variant.Id,
                        CurrentSku = variant.Sku,
                        SuggestedSku = variant.IsDefault ? $"{baseCode}-DEFAULT" : $"{baseCode}-{index + 1:00}"
                    })
                    .ToList()
            };
        }).ToList();

        return Ok(suggestions);
    }

    [HttpGet("export.xlsx")]
    [HasPermission("product.export")]
    public async Task<IActionResult> ExportExcel([FromQuery] List<Guid>? ids = null, [FromQuery] List<string>? columns = null)
    {
        var query = ProductQuery();
        if (ids is { Count: > 0 })
        {
            var selectedIds = ids.Where(id => id != Guid.Empty).Distinct().ToList();
            query = query.Where(x => selectedIds.Contains(x.Id));
        }

        var products = await query
            .OrderBy(x => x.Brand.Name)
            .ThenBy(x => x.Category.Name)
            .ThenBy(x => x.Name)
            .ToListAsync();

        var exportHeaders = ProductExcelColumns.ResolveExportHeaders(columns);
        var rows = new List<List<string>> { exportHeaders };
        rows.AddRange(products.Select(product =>
        {
            var values = BuildProductExcelValues(product);
            return exportHeaders.Select(header => values.TryGetValue(header, out var value) ? value : string.Empty).ToList();
        }));

        var bytes = SimpleXlsx.Create("Products", rows);
        await LogSensitiveActionAsync(
            "Export",
            "Product",
            "excel",
            new
            {
                Count = products.Count,
                Columns = exportHeaders,
                SelectedIds = ids?.Where(id => id != Guid.Empty).Distinct().ToList() ?? new List<Guid>()
            });

        return File(bytes, ProductExcelColumns.ContentType, $"huy-phat-products-{DateTime.UtcNow:yyyyMMdd-HHmm}.xlsx");
    }

    [HttpGet("template.xlsx")]
    [HasPermission("product.export")]
    public async Task<IActionResult> DownloadExcelTemplate()
    {
        var firstCategory = await _context.Categories.AsNoTracking().OrderBy(x => x.Name).FirstOrDefaultAsync();
        var firstBrand = await _context.Brands.AsNoTracking().OrderBy(x => x.Name).FirstOrDefaultAsync();
        var sampleCode = $"HP-{DateTime.UtcNow:yyMMdd}-001";

        var rows = new List<List<string>>
        {
            ProductExcelColumns.Headers.ToList(),
            new()
            {
                sampleCode,
                "Tên sản phẩm mẫu",
                SlugHelper.Create("Tên sản phẩm mẫu"),
                firstCategory?.Slug ?? firstCategory?.Name ?? string.Empty,
                firstBrand?.Slug ?? firstBrand?.Name ?? string.Empty,
                "100000",
                "120000",
                "10",
                "active",
                "Có VAT",
                "/uploads/products/sample.webp",
                "/uploads/products/sample.webp | /uploads/products/sample-2.webp",
                "THÔNG SỐ KỸ THUẬT | Thương hiệu | Huy Phát | Tình trạng | Hàng mới",
                "<p><strong>MÔ TẢ SẢN PHẨM</strong></p><ul><li>Nội dung mô tả sản phẩm.</li></ul>",
                string.Empty,
                string.Empty,
                "10",
                "0",
                "0",
                "[{\"GroupName\":\"Thông số kỹ thuật\",\"Name\":\"Thương hiệu\",\"Value\":\"Huy Phát\"}]",
                "[]",
                $"[{{\"Sku\":\"{sampleCode}-DEFAULT\",\"Price\":100000,\"OriginalPrice\":120000,\"Stock\":10,\"Image\":\"/uploads/products/sample.webp\",\"IsDefault\":true,\"Status\":\"active\",\"OptionValues\":[]}}]"
            }
        };

        var bytes = SimpleXlsx.Create("Products", rows);
        await LogSensitiveActionAsync(
            "DownloadTemplate",
            "Product",
            "template.xlsx",
            new { Template = "legacy", Headers = ProductExcelColumns.Headers });

        return File(bytes, ProductExcelColumns.ContentType, "mau-dang-san-pham-huy-phat.xlsx");
    }

    [HttpGet("template-v2.xlsx")]
    [HasPermission("product.export")]
    public async Task<IActionResult> DownloadExcelTemplateV2([FromQuery] string type = "full")
    {
        var firstCategory = await _context.Categories.AsNoTracking().OrderBy(x => x.Name).FirstOrDefaultAsync();
        var firstBrand = await _context.Brands.AsNoTracking().OrderBy(x => x.Name).FirstOrDefaultAsync();
        var sampleCode = $"HP-{DateTime.UtcNow:yyMMdd}-001";
        var templateType = (type ?? "full").Trim().ToLowerInvariant();
        var headers = ProductExcelColumns.ResolveTemplateHeaders(templateType);
        var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["ProductCode"] = sampleCode,
            ["Name"] = "Ten san pham mau",
            ["Slug"] = SlugHelper.Create("Ten san pham mau"),
            ["Category"] = firstCategory?.Slug ?? firstCategory?.Name ?? string.Empty,
            ["Brand"] = firstBrand?.Slug ?? firstBrand?.Name ?? string.Empty,
            ["Price"] = "100000",
            ["OriginalPrice"] = "120000",
            ["Stock"] = "10",
            ["Status"] = "active",
            ["Badge"] = "Co VAT",
            ["Image"] = "/uploads/products/sample.webp",
            ["GalleryImages"] = "/uploads/products/sample.webp | /uploads/products/sample-2.webp",
            ["ShortDescription"] = "Thong so ky thuat | Thuong hieu | Huy Phat | Tinh trang | Hang moi",
            ["Description"] = "<p><strong>MO TA SAN PHAM</strong></p><ul><li>Noi dung mo ta san pham.</li></ul>",
            ["OverviewHtml"] = string.Empty,
            ["OverviewJson"] = string.Empty,
            ["Rating"] = "10",
            ["ReviewCount"] = "0",
            ["SoldCount"] = "0",
            ["SpecificationsJson"] = "[{\"GroupName\":\"Thong so ky thuat\",\"Name\":\"Thuong hieu\",\"Value\":\"Huy Phat\"}]",
            ["OptionsJson"] = "[]",
            ["VariantsJson"] = $"[{{\"Sku\":\"{sampleCode}-DEFAULT\",\"Price\":100000,\"OriginalPrice\":120000,\"Stock\":10,\"Image\":\"/uploads/products/sample.webp\",\"IsDefault\":true,\"Status\":\"active\",\"OptionValues\":[]}}]"
        };

        var rows = new List<List<string>>
        {
            headers,
            headers.Select(header => values.TryGetValue(header, out var value) ? value : string.Empty).ToList()
        };

        var bytes = SimpleXlsx.Create("Products", rows);
        await LogSensitiveActionAsync(
            "DownloadTemplate",
            "Product",
            $"template-v2:{templateType}",
            new { Template = templateType, Headers = headers });

        return File(bytes, ProductExcelColumns.ContentType, $"mau-san-pham-huy-phat-{templateType}.xlsx");
    }

    [HttpPost("import-excel")]
    [HasPermission("product.import")]
    [RequestSizeLimit(25_000_000)]
    public async Task<IActionResult> ImportExcel(IFormFile? file, [FromQuery] bool dryRun = false)
    {
        if (file is null || file.Length == 0)
            return BadRequest("Vui lòng chọn file Excel.");

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension != ".xlsx")
            return BadRequest("Hiện hệ thống hỗ trợ file .xlsx. Vui lòng tải file mẫu và nhập lại.");

        await using var stream = file.OpenReadStream();
        var rows = SimpleXlsx.Read(stream);
        if (rows.Count < 2)
            return BadRequest("File Excel chưa có dữ liệu sản phẩm.");

        var headerMap = ProductExcelColumns.BuildHeaderMap(rows[0]);
        var result = new ProductExcelImportResult();

        for (var index = 1; index < rows.Count; index++)
        {
            var rowNumber = index + 1;
            var row = rows[index];
            if (row.All(string.IsNullOrWhiteSpace))
                continue;

            try
            {
                var dto = await ProductExcelColumns.ToDto(row, headerMap, _context);
                var existing = await _context.Products
                    .IgnoreQueryFilters()
                    .Include(x => x.ProductImages)
                    .Include(x => x.Specifications)
                    .Include(x => x.ProductOptions).ThenInclude(o => o.Values)
                    .Include(x => x.ProductVariants)
                        .ThenInclude(v => v.VariantOptionValues)
                            .ThenInclude(vov => vov.ProductOptionValue)
                    .FirstOrDefaultAsync(x => x.ProductCode == dto.ProductCode);

                var normalized = await NormalizeAndValidateAsync(dto, existing?.Id);
                if (normalized.Error is not null)
                {
                    result.Errors.Add(new ProductExcelImportError(rowNumber, dto.ProductCode, normalized.Error));
                    continue;
                }

                if (dryRun)
                {
                    if (existing is null) result.Created++;
                    else result.Updated++;
                    continue;
                }

                if (existing is null)
                {
                    CreateProductFromNormalized(dto, normalized);
                    result.Created++;
                }
                else
                {
                    UpdateProductFromNormalized(existing, dto, normalized);
                    result.Updated++;
                }
            }
            catch (Exception ex)
            {
                result.Errors.Add(new ProductExcelImportError(rowNumber, ProductExcelColumns.GetCell(row, headerMap, "ProductCode"), ex.Message));
            }
        }

        if (!dryRun && (result.Created > 0 || result.Updated > 0))
            await _context.SaveChangesAsync();

        result.TotalRows = Math.Max(0, rows.Count - 1);
        result.ValidRows = result.Created + result.Updated;
        result.SkippedRows = result.Errors.Count;
        result.DryRun = dryRun;

        return Ok(result);
    }

    [HttpPost("import-excel-v2")]
    [HasPermission("product.import")]
    [RequestSizeLimit(25_000_000)]
    public async Task<IActionResult> ImportExcelV2(
        IFormFile? file,
        [FromQuery] bool dryRun = true,
        [FromQuery] string mode = "patch_non_empty",
        [FromQuery] string? batchId = null)
    {
        if (file is null || file.Length == 0)
            return BadRequest("Vui long chon file Excel.");

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension != ".xlsx")
            return BadRequest("He thong chi ho tro file .xlsx.");

        var importMode = NormalizeImportMode(mode);
        var importBatchId = string.IsNullOrWhiteSpace(batchId) ? CreateExcelImportBatchId() : batchId.Trim();
        var patchOnlyNonEmpty = importMode == "patch_non_empty";
        var (result, plans) = await BuildProductExcelImportPlanAsync(file, importMode, patchOnlyNonEmpty);
        result.DryRun = dryRun;
        result.BatchId = importBatchId;
        result.Mode = importMode;

        if (result.Errors.Count > 0 || dryRun)
            return Ok(result);

        foreach (var plan in plans)
        {
            var existing = await LoadProductForExcelImportAsync(plan.ProductCode);
            var normalized = await NormalizeAndValidateAsync(plan.Dto, existing?.Id);
            if (normalized.Error is not null)
            {
                result.Errors.Add(new ProductExcelImportError(plan.Row, plan.ProductCode, normalized.Error));
                continue;
            }

            if (existing is null)
            {
                var created = CreateProductFromNormalized(plan.Dto, normalized);
                AddExcelImportHistory(created, null, $"Excel import batch {importBatchId} row {plan.Row}");
            }
            else
            {
                var before = ProductImportSnapshot.From(existing);
                UpdateProductFromNormalized(existing, plan.Dto, normalized);
                AddExcelImportHistory(existing, before, $"Excel import batch {importBatchId} row {plan.Row}");
            }
        }

        if (result.Errors.Count == 0 && result.ValidRows > 0)
            await _context.SaveChangesAsync();

        result.SkippedRows = result.Errors.Count;
        return Ok(result);
    }

    [HttpGet("import-history")]
    [HasPermission("product.import")]
    public async Task<ActionResult<List<ProductExcelImportBatchDto>>> GetImportHistory([FromQuery] int take = 20)
    {
        take = Math.Clamp(take, 1, 100);
        var histories = await _context.PriceChangeHistories
            .Where(x => x.Reason.StartsWith("Excel import batch "))
            .OrderByDescending(x => x.ChangedAt)
            .Take(take * 50)
            .ToListAsync();

        var batches = histories
            .Select(x => new { History = x, BatchId = ExtractExcelImportBatchId(x.Reason) })
            .Where(x => !string.IsNullOrWhiteSpace(x.BatchId))
            .GroupBy(x => x.BatchId!)
            .Select(group => new ProductExcelImportBatchDto
            {
                BatchId = group.Key,
                ChangedBy = group.OrderByDescending(x => x.History.ChangedAt).First().History.ChangedBy,
                ImportedAt = group.Min(x => x.History.ChangedAt),
                Updated = group.Select(x => x.History.ProductId).Distinct().Count(),
                PriceChanges = group.Count(),
                RolledBack = group.All(x => x.History.RolledBackAt.HasValue),
                Items = group
                    .OrderByDescending(x => x.History.ChangedAt)
                    .Take(10)
                    .Select(x => new ProductExcelImportBatchItemDto
                    {
                        ProductId = x.History.ProductId,
                        ProductName = x.History.ProductName,
                        Sku = x.History.Sku,
                        OldPrice = x.History.OldPrice,
                        NewPrice = x.History.NewPrice,
                        OldOriginalPrice = x.History.OldOriginalPrice,
                        NewOriginalPrice = x.History.NewOriginalPrice,
                        OldBadge = x.History.OldBadge,
                        NewBadge = x.History.NewBadge
                    })
                    .ToList()
            })
            .OrderByDescending(x => x.ImportedAt)
            .Take(take)
            .ToList();

        return Ok(batches);
    }

    [HttpPost("import-history/{batchId}/rollback")]
    [HasPermission("product.import")]
    public async Task<ActionResult<ProductExcelImportRollbackResultDto>> RollbackImportBatch(string batchId)
    {
        if (string.IsNullOrWhiteSpace(batchId))
            return BadRequest("Batch import khong hop le.");

        var histories = await _context.PriceChangeHistories
            .Where(x => x.Reason.Contains($"Excel import batch {batchId}") && !x.RolledBackAt.HasValue && !x.IsRollback)
            .OrderBy(x => x.ChangedAt)
            .ToListAsync();

        if (histories.Count == 0)
            return NotFound("Khong tim thay batch import can rollback hoac batch da rollback.");

        var affectedProducts = 0;
        foreach (var history in histories)
        {
            var product = await _context.Products
                .IgnoreQueryFilters()
                .Include(x => x.ProductVariants)
                .FirstOrDefaultAsync(x => x.Id == history.ProductId);

            if (product is null)
                continue;

            var variant = history.ProductVariantId.HasValue
                ? product.ProductVariants.FirstOrDefault(x => x.Id == history.ProductVariantId.Value)
                : product.ProductVariants.OrderByDescending(x => x.IsDefault).FirstOrDefault();

            product.Badge = history.OldBadge;
            if (variant is not null)
            {
                variant.Price = history.OldPrice;
                variant.OriginalPrice = history.OldOriginalPrice;
                if (variant.IsDefault)
                {
                    product.Price = history.OldPrice;
                    product.OriginalPrice = history.OldOriginalPrice;
                }
            }
            else
            {
                product.Price = history.OldPrice;
                product.OriginalPrice = history.OldOriginalPrice;
            }

            history.RolledBackAt = DateTime.UtcNow;
            affectedProducts++;
        }

        var stockTransactions = await _context.InventoryTransactions
            .Where(x => x.Note.Contains($"Excel import batch {batchId}") && x.Quantity != 0)
            .ToListAsync();

        foreach (var transaction in stockTransactions)
        {
            var product = await _context.Products.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Id == transaction.ProductId);
            if (product is null)
                continue;

            product.Stock = Math.Max(0, product.Stock - transaction.Quantity);
            _context.InventoryTransactions.Add(new InventoryTransaction
            {
                ProductId = transaction.ProductId,
                Quantity = -transaction.Quantity,
                Type = InventoryTransactionType.Adjustment,
                Note = $"Rollback Excel import batch {batchId}: reverse {transaction.Quantity}"
            });
        }

        await _context.SaveChangesAsync();
        await LogSensitiveActionAsync("Product.Import.Rollback", "ProductExcelImport", batchId, new { BatchId = batchId, Products = affectedProducts });

        return Ok(new ProductExcelImportRollbackResultDto
        {
            BatchId = batchId,
            RolledBackProducts = affectedProducts,
            ReversedStockTransactions = stockTransactions.Count
        });
    }

    [HttpGet("{id:guid}")]
    [HasPermission("product.view")]
    public async Task<ActionResult<ProductResponseDto>> GetById(Guid id)
    {
        var product = await ProductQuery().FirstOrDefaultAsync(x => x.Id == id);
        return product is null ? NotFound() : Ok(ToDto(product));
    }

    [HttpPost("import-from-url")]
    [HasPermission("product.import")]
    public async Task<ActionResult<ProductImportPreviewDto>> ImportFromUrl(ProductImportUrlRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Url))
            return BadRequest("Vui lòng nhập link sản phẩm.");

        if (!Uri.TryCreate(request.Url.Trim(), UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            return BadRequest("Link sản phẩm không hợp lệ.");
        }

        try
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(TimeSpan.FromSeconds(15));

            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (compatible; KingCommerceProductImporter/1.0)");
            client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("vi-VN,vi;q=0.9,en;q=0.8");

            var html = await client.GetStringAsync(uri, timeout.Token);
            var preview = ProductImportParser.Parse(html, uri);

            if (string.IsNullOrWhiteSpace(preview.Name) &&
                string.IsNullOrWhiteSpace(preview.ShortDescription) &&
                string.IsNullOrWhiteSpace(preview.Description))
            {
                return BadRequest("Không đọc được tên, thông số hoặc mô tả từ link này.");
            }
            return Ok(preview);
        }
        catch (OperationCanceledException)
        {
            return BadRequest("Website phản hồi quá lâu. Vui lòng thử link khác hoặc nhập tay.");
        }
        catch (HttpRequestException)
        {
            return BadRequest("Không thể truy cập link sản phẩm này. Vui lòng kiểm tra link hoặc nhập tay.");
        }
    }

    [HttpPost]
    [HasPermission("product.create")]
    public async Task<ActionResult<ProductResponseDto>> Create(ProductUpsertDto dto)
    {
        try
        {
            // Validate category and brand first
            if (!dto.IsValidCategoryAndBrand())
                return BadRequest(new { message = "Vui lòng chọn danh mục và thương hiệu hợp lệ." });

            var normalized = await NormalizeAndValidateAsync(dto);
            if (normalized.Error is not null)
                return BadRequest(new { message = normalized.Error });

            var product = CreateProductFromNormalized(dto, normalized);
            await _context.SaveChangesAsync();

            var created = await ProductQuery().FirstAsync(x => x.Id == product.Id);
            return Ok(ToDto(created));
        }
        catch (DbUpdateException ex)
        {
            return StatusCode(400, new { message = $"Lỗi cơ sở dữ liệu: {ex.InnerException?.Message ?? ex.Message}" });
        }
        catch (Exception ex)
        {
            // Return full exception for debugging (temporary)
            return StatusCode(500, new { message = ex.ToString() });
        }
    }

    [HttpPut("{id:guid}")]
    [HasPermission("product.update")]
    public async Task<ActionResult<ProductResponseDto>> Update(Guid id, ProductUpsertDto dto)
    {
        try
        {
            // Validate category and brand first
            if (!dto.IsValidCategoryAndBrand())
                return BadRequest(new { message = "Vui lòng chọn danh mục và thương hiệu hợp lệ." });

            var normalized = await NormalizeAndValidateAsync(dto, id);
            if (normalized.Error is not null)
                return BadRequest(new { message = normalized.Error });

            var product = await _context.Products
                .Include(x => x.ProductImages)
                .Include(x => x.Specifications)
                .Include(x => x.ProductOptions).ThenInclude(o => o.Values)
                .Include(x => x.ProductVariants)
                    .ThenInclude(v => v.VariantOptionValues)
                        .ThenInclude(vov => vov.ProductOptionValue)
                .FirstOrDefaultAsync(x => x.Id == id);

            if (product is null)
                return NotFound(new { message = "Sản phẩm không tồn tại." });

            try
            {
                await UpdateProductFromNormalized(product, dto, normalized);
                await _context.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                // Return full exception for debugging purposes (temporary)
                return StatusCode(500, new { message = ex.ToString() });
            }

            var updated = await ProductQuery().FirstAsync(x => x.Id == id);
            return Ok(ToDto(updated));
        }
        catch (DbUpdateConcurrencyException)
        {
            return StatusCode(409, new { message = "Sản phẩm đã được chỉnh sửa bởi người dùng khác. Vui lòng tải lại trang và thử lại." });
        }
        catch (DbUpdateException ex)
        {
            return StatusCode(400, new { message = $"Lỗi cơ sở dữ liệu: {ex.InnerException?.Message ?? ex.Message}" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = $"Lỗi máy chủ: {ex.Message}" });
        }
    }

    [HttpPatch("{id:guid}/quick-edit")]
    public async Task<ActionResult<ProductResponseDto>> QuickEdit(Guid id, ProductQuickEditDto dto)
    {
        var product = await _context.Products
            .Include(x => x.ProductVariants)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (product is null)
            return NotFound();

        var name = Regex.Replace(dto.Name?.Trim() ?? string.Empty, @"\s+", " ");
        if (string.IsNullOrWhiteSpace(name))
            return BadRequest("Tên sản phẩm không được để trống.");

        var productCode = Regex.Replace(dto.ProductCode?.Trim() ?? string.Empty, @"\s+", " ").ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(productCode))
            return BadRequest("Mã sản phẩm không được để trống.");

        if (await _context.Products.AnyAsync(x => x.Id != id && x.ProductCode == productCode))
            return BadRequest("Mã sản phẩm đã tồn tại.");

        if (!product.ProductVariants.Any())
            return BadRequest("San pham chua co phan loai. Vui long vao chinh sua chi tiet de tao phan loai.");

        var requestedVariants = dto.Variants?.Where(x => x.Id.HasValue).ToList() ?? new List<ProductQuickEditVariantDto>();
        if (!requestedVariants.Any() && !string.IsNullOrWhiteSpace(dto.Sku))
        {
            var fallbackVariant = product.ProductVariants.FirstOrDefault(x => x.IsDefault)
                ?? product.ProductVariants.OrderBy(x => x.CreatedAt).FirstOrDefault();

            if (fallbackVariant is not null)
            {
                requestedVariants.Add(new ProductQuickEditVariantDto
                {
                    Id = fallbackVariant.Id,
                    Sku = dto.Sku,
                    Price = dto.Price,
                    OriginalPrice = dto.OriginalPrice
                });
            }
        }

        if (!requestedVariants.Any())
            return BadRequest("Vui long chon it nhat mot phan loai de cap nhat.");

        var productVariantIds = product.ProductVariants.Select(x => x.Id).ToHashSet();
        if (requestedVariants.Any(x => !x.Id.HasValue || !productVariantIds.Contains(x.Id.Value)))
            return BadRequest("Phan loai khong thuoc san pham nay.");

        var normalizedVariants = requestedVariants.Select(variant =>
        {
            var normalizedSku = Regex.Replace(variant.Sku?.Trim() ?? string.Empty, @"\s+", " ").ToUpperInvariant();
            return new ProductQuickEditVariantDto
            {
                Id = variant.Id,
                Sku = normalizedSku,
                Price = variant.Price,
                OriginalPrice = variant.OriginalPrice
            };
        }).ToList();

        if (normalizedVariants.Any(x => string.IsNullOrWhiteSpace(x.Sku)))
            return BadRequest("SKU/ma ban hang khong duoc de trong.");

        if (normalizedVariants.GroupBy(x => x.Sku).Any(x => x.Count() > 1))
            return BadRequest("SKU/ma ban hang bi trung trong cac phan loai dang sua.");

        if (normalizedVariants.Any(x => x.Price < 0))
            return BadRequest("Gia ban khong duoc am.");

        if (normalizedVariants.Any(x => x.OriginalPrice.HasValue && x.OriginalPrice.Value < 0))
            return BadRequest("Gia niem yet khong duoc am.");

        if (normalizedVariants.Any(x => x.OriginalPrice.HasValue && x.OriginalPrice.Value > 0 && x.OriginalPrice.Value < x.Price))
            return BadRequest("Gia niem yet khong nen nho hon gia ban.");

        foreach (var variant in normalizedVariants)
        {
            if (await _context.ProductVariants.AnyAsync(x => x.Id != variant.Id!.Value && x.Sku == variant.Sku))
                return BadRequest($"SKU/ma ban hang da ton tai: {variant.Sku}");
        }

        var touchesProductIdentity =
            !string.Equals(product.Name, name, StringComparison.Ordinal) ||
            !string.Equals(product.ProductCode, productCode, StringComparison.OrdinalIgnoreCase) ||
            normalizedVariants.Any(variantDto =>
            {
                var variant = product.ProductVariants.First(x => x.Id == variantDto.Id!.Value);
                return !string.Equals(variant.Sku, variantDto.Sku, StringComparison.OrdinalIgnoreCase);
            });

        var touchesPrice = normalizedVariants.Any(variantDto =>
        {
            var variant = product.ProductVariants.First(x => x.Id == variantDto.Id!.Value);
            return variant.Price != variantDto.Price || variant.OriginalPrice != variantDto.OriginalPrice;
        });

        if (touchesProductIdentity && !await CurrentUserHasPermissionAsync("product.update"))
            return Forbid();

        if (touchesPrice && !await CurrentUserHasPermissionAsync("product.price.update"))
            return Forbid();

        var beforeQuickEdit = ProductImportSnapshot.From(product);
        product.Name = name;
        product.ProductCode = productCode;
        product.UpdatedAt = DateTime.UtcNow;

        foreach (var variantDto in normalizedVariants)
        {
            var variant = product.ProductVariants.First(x => x.Id == variantDto.Id!.Value);
            variant.Sku = variantDto.Sku;
            variant.Price = variantDto.Price;
            variant.OriginalPrice = variantDto.OriginalPrice;
            variant.UpdatedAt = DateTime.UtcNow;
        }

        var defaultVariantForPrice = product.ProductVariants.FirstOrDefault(x => x.IsDefault)
            ?? product.ProductVariants.OrderBy(x => x.CreatedAt).First();

        product.Price = defaultVariantForPrice.Price;
        product.OriginalPrice = defaultVariantForPrice.OriginalPrice;

        AddExcelImportHistory(product, beforeQuickEdit, "Quick edit product code/variant prices");
        await _context.SaveChangesAsync();

        var updatedQuickEditProduct = await ProductQuery().FirstAsync(x => x.Id == id);
        return Ok(ToDto(updatedQuickEditProduct));

        var defaultVariant = product.ProductVariants.FirstOrDefault(x => x.IsDefault)
            ?? product.ProductVariants.OrderBy(x => x.CreatedAt).FirstOrDefault();

        if (defaultVariant is null)
            return BadRequest("Sản phẩm chưa có biến thể mặc định. Vui lòng vào chỉnh sửa chi tiết để chuẩn hóa biến thể.");

        var sku = Regex.Replace(dto.Sku?.Trim() ?? string.Empty, @"\s+", " ").ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(sku))
            sku = productCode;

        if (await _context.ProductVariants.AnyAsync(x => x.Id != defaultVariant.Id && x.Sku == sku))
            return BadRequest("SKU/mã bán hàng đã tồn tại.");

        if (dto.Price < 0)
            return BadRequest("Giá bán không được âm.");

        if (dto.OriginalPrice.HasValue && dto.OriginalPrice.Value < 0)
            return BadRequest("Giá niêm yết không được âm.");

        if (dto.OriginalPrice.HasValue && dto.OriginalPrice.Value > 0 && dto.OriginalPrice.Value < dto.Price)
            return BadRequest("Giá niêm yết không nên nhỏ hơn giá bán.");

        var before = ProductImportSnapshot.From(product);
        product.ProductCode = productCode;
        product.Price = dto.Price;
        product.OriginalPrice = dto.OriginalPrice;
        product.UpdatedAt = DateTime.UtcNow;

        defaultVariant.Sku = sku;
        defaultVariant.Price = dto.Price;
        defaultVariant.OriginalPrice = dto.OriginalPrice;
        defaultVariant.UpdatedAt = DateTime.UtcNow;

        AddExcelImportHistory(product, before, "Quick edit product code/price");
        await _context.SaveChangesAsync();

        var updated = await ProductQuery().FirstAsync(x => x.Id == id);
        return Ok(ToDto(updated));
    }

    [HttpDelete("{id:guid}")]
    [HasPermission("product.delete")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var product = await _context.Products.FindAsync(id);
        if (product is null)
            return NotFound();

        product.IsDeleted = true;
        product.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("discounts/apply")]
    [HasPermission("product.price.update")]
    public async Task<ActionResult<AdminDiscountApplyResultDto>> ApplyDiscount(AdminDiscountApplyDto dto)
    {
        var percent = dto.Percent;
        if (percent <= 0 || percent >= 100)
            return BadRequest("Percent must be greater than 0 and less than 100.");

        var scope = (dto.Scope ?? string.Empty).Trim().ToLowerInvariant();
        var query = _context.Products
            .Include(x => x.ProductVariants)
            .Where(x => !x.IsDeleted);

        if (scope == "category")
        {
            var categoryIds = dto.CategoryIds.Distinct().ToList();
            if (!categoryIds.Any())
                return BadRequest("Vui lòng chọn ít nhất một danh mục.");

            query = query.Where(x => categoryIds.Contains(x.CategoryId));
        }
        else if (scope == "brand")
        {
            var brandIds = dto.BrandIds.Distinct().ToList();
            if (!brandIds.Any())
                return BadRequest("Vui lòng chọn ít nhất một thương hiệu.");

            query = query.Where(x => brandIds.Contains(x.BrandId));
        }
        else if (scope == "product")
        {
            var productIds = dto.ProductIds.Distinct().ToList();
            if (!productIds.Any())
                return BadRequest("Vui lòng chọn ít nhất một sản phẩm.");

            query = query.Where(x => productIds.Contains(x.Id));
        }
        else if (scope == "variant")
        {
            var variantIds = dto.VariantIds.Distinct().ToList();
            if (!variantIds.Any())
                return BadRequest("Vui lòng chọn ít nhất một phân loại.");

            query = query.Where(x => x.ProductVariants.Any(v => variantIds.Contains(v.Id)));
        }
        else
        {
            return BadRequest("Phạm vi giảm giá chưa được hỗ trợ.");
        }

        var products = await query.ToListAsync();
        var updatedVariants = 0;
        var badge = string.IsNullOrWhiteSpace(dto.Badge)
            ? $"Sale -{percent:0.#}%"
            : dto.Badge.Trim();
        MarketingCampaign? campaign = null;
        var shouldCreateCampaign = dto.CreateCampaign || !string.IsNullOrWhiteSpace(dto.CampaignName) || dto.IsFlashSale;

        if (dto.CampaignId.HasValue)
        {
            campaign = await _context.MarketingCampaigns.FirstOrDefaultAsync(x => x.Id == dto.CampaignId.Value);
        }

        if (campaign is null && shouldCreateCampaign)
        {
            campaign = new MarketingCampaign
            {
                Id = Guid.NewGuid(),
                Name = string.IsNullOrWhiteSpace(dto.CampaignName) ? $"Chiến dịch giảm {percent:0.#}%" : dto.CampaignName.Trim(),
                Description = dto.Description?.Trim() ?? string.Empty,
                LandingPageUrl = dto.LandingPageUrl?.Trim() ?? string.Empty,
                VoucherCode = dto.VoucherCode?.Trim() ?? string.Empty,
                Scope = scope,
                DiscountPercent = percent,
                StartDate = dto.StartDate ?? DateTime.UtcNow,
                EndDate = dto.EndDate ?? DateTime.UtcNow.AddDays(7),
                IsFlashSale = dto.IsFlashSale,
                IsActive = true,
                MinQuantity = Math.Max(0, dto.MinQuantity),
                VipOnly = dto.VipOnly,
                Badge = badge,
                ProductIds = JoinIds(dto.ProductIds),
                CategoryIds = JoinIds(dto.CategoryIds),
                BrandIds = JoinIds(dto.BrandIds),
                VariantIds = JoinIds(dto.VariantIds)
            };
            _context.MarketingCampaigns.Add(campaign);
        }
        else if (campaign is not null)
        {
            campaign.Scope = scope;
            campaign.DiscountPercent = percent;
            campaign.Badge = badge;
            campaign.ProductIds = JoinIds(dto.ProductIds);
            campaign.CategoryIds = JoinIds(dto.CategoryIds);
            campaign.BrandIds = JoinIds(dto.BrandIds);
            campaign.VariantIds = JoinIds(dto.VariantIds);
            campaign.UpdatedAt = DateTime.UtcNow;
        }

        foreach (var product in products)
        {
            var targetVariants = scope == "variant"
                ? product.ProductVariants.Where(v => dto.VariantIds.Contains(v.Id)).ToList()
                : product.ProductVariants.ToList();

            foreach (var variant in targetVariants)
            {
                var originalPrice = variant.OriginalPrice.HasValue && variant.OriginalPrice > variant.Price
                    ? variant.OriginalPrice.Value
                    : variant.Price;
                var oldPrice = variant.Price;
                var oldOriginalPrice = variant.OriginalPrice;
                variant.OriginalPrice = originalPrice;
                variant.Price = ApplyPercentDiscount(originalPrice, percent);
                variant.UpdatedAt = DateTime.UtcNow;
                updatedVariants++;

                _context.PriceChangeHistories.Add(new PriceChangeHistory
                {
                    Id = Guid.NewGuid(),
                    ProductId = product.Id,
                    ProductVariantId = variant.Id,
                    CampaignId = campaign?.Id ?? dto.CampaignId,
                    ProductName = product.Name,
                    VariantName = variant.Name,
                    Sku = variant.Sku,
                    OldPrice = oldPrice,
                    NewPrice = variant.Price,
                    OldOriginalPrice = oldOriginalPrice,
                    NewOriginalPrice = variant.OriginalPrice,
                    OldBadge = product.Badge,
                    NewBadge = badge,
                    DiscountPercent = percent,
                    Reason = string.IsNullOrWhiteSpace(dto.Reason)
                        ? (campaign?.Name ?? $"Giảm giá {percent:0.#}%")
                        : dto.Reason.Trim(),
                    ChangedBy = User.Identity?.Name ?? User.FindFirst("email")?.Value ?? "Admin",
                    ChangedAt = DateTime.UtcNow
                });
            }

            var defaultVariant = product.ProductVariants.FirstOrDefault(v => v.IsDefault)
                ?? product.ProductVariants.OrderBy(v => v.CreatedAt).FirstOrDefault();

            if (defaultVariant is not null)
            {
                product.Price = defaultVariant.Price;
                product.OriginalPrice = defaultVariant.OriginalPrice;
            }

            product.Badge = badge;
            product.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();

        return Ok(new AdminDiscountApplyResultDto
        {
            ProductCount = products.Count,
            VariantCount = updatedVariants,
            CampaignId = campaign?.Id ?? dto.CampaignId
        });
    }

    private IQueryable<Product> ProductQuery()
    {
        return _context.Products
            .Include(x => x.Brand)
            .Include(x => x.Category)
            .Include(x => x.ProductImages)
            .Include(x => x.ProductVariants)
                .ThenInclude(v => v.VariantOptionValues)
                    .ThenInclude(vov => vov.ProductOptionValue)
            .Include(x => x.ProductOptions)
                .ThenInclude(o => o.Values)
            .Include(x => x.Specifications)
            .AsNoTracking();
    }

    private async Task<bool> CurrentUserHasPermissionAsync(string permission)
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdValue, out var userId))
            return false;

        var user = await _context.Users
            .AsNoTracking()
            .Include(x => x.Role)
                .ThenInclude(x => x.RolePermissions)
                    .ThenInclude(x => x.Permission)
            .FirstOrDefaultAsync(x => x.Id == userId && !x.IsDeleted && x.IsActive);

        if (user?.Role is null)
            return false;

        if (user.Role.Name.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase)
            || user.Role.Name.Equals("Admin", StringComparison.OrdinalIgnoreCase))
            return true;

        return user.Role.RolePermissions.Any(x =>
            !x.Permission.IsDeleted &&
            x.Permission.Name.Equals(permission, StringComparison.OrdinalIgnoreCase));
    }

    private async Task LogSensitiveActionAsync(string action, string entityName, string entityId, object? newValues = null)
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdValue, out var userId))
            return;

        await _auditLogService.LogActionAsync(
            userId,
            action,
            entityName,
            entityId,
            newValues: newValues,
            changedColumns: action);
    }

    private async Task<(ProductExcelImportResult Result, List<ProductExcelImportPlan> Plans)> BuildProductExcelImportPlanAsync(
        IFormFile file,
        string importMode = "upsert",
        bool patchOnlyNonEmpty = false)
    {
        await using var stream = file.OpenReadStream();
        var rows = SimpleXlsx.Read(stream);
        if (rows.Count < 2)
        {
            return (new ProductExcelImportResult
            {
                TotalRows = 0,
                SkippedRows = 1,
                Errors = new List<ProductExcelImportError>
                {
                    new(1, string.Empty, "File Excel chua co du lieu san pham.")
                }
            }, new List<ProductExcelImportPlan>());
        }

        var baseHeaderMap = ProductExcelColumns.BuildHeaderMap(rows[0]);
        var result = new ProductExcelImportResult();
        var plans = new List<ProductExcelImportPlan>();
        var productCodesInFile = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var slugsInFile = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var skusInFile = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        if (!ProductExcelColumns.HasHeader(baseHeaderMap, "ProductCode"))
        {
            result.TotalRows = Math.Max(0, rows.Count - 1);
            result.SkippedRows = result.TotalRows;
            result.Errors.Add(new ProductExcelImportError(1, string.Empty, "File import bat buoc co cot dinh danh san pham: ProductCode / Ma san pham / SKU / Model. Cac cot khac co the thieu neu chi cap nhat mot phan."));
            return (result, plans);
        }

        for (var index = 1; index < rows.Count; index++)
        {
            var rowNumber = index + 1;
            var row = rows[index];
            if (row.All(string.IsNullOrWhiteSpace))
                continue;

            var headerMap = baseHeaderMap;
            try
            {
                headerMap = patchOnlyNonEmpty
                    ? ProductExcelColumns.RemoveBlankHeadersForRow(baseHeaderMap, row, keepHeaders: new[] { "ProductCode" })
                    : baseHeaderMap;
                var dto = await ProductExcelColumns.ToDto(row, headerMap, _context);
                var existing = await LoadProductForExcelImportAsync(dto.ProductCode);
                if (importMode == "create_only" && existing is not null)
                {
                    result.Errors.Add(new ProductExcelImportError(rowNumber, dto.ProductCode, "Che do chi tao moi: ProductCode da ton tai, dong nay khong duoc import."));
                    continue;
                }

                if (importMode == "update_only" && existing is null)
                {
                    result.Errors.Add(new ProductExcelImportError(rowNumber, dto.ProductCode, "Che do chi cap nhat: ProductCode chua ton tai trong he thong."));
                    continue;
                }

                if (existing is null)
                    await ApplyMinimalImportDefaultsAsync(dto);
                else
                    ApplyExistingProductDefaults(dto, existing, headerMap);

                var rawStatus = ProductExcelColumns.GetCell(row, headerMap, "Status");
                var rowErrors = ValidateExcelRow(dto, rawStatus, row, headerMap);
                var normalizedCode = dto.ProductCode.Trim().ToUpperInvariant();
                var normalizedSlug = string.IsNullOrWhiteSpace(dto.Slug) ? SlugHelper.Create(dto.Name) : SlugHelper.Create(dto.Slug);

                if (!string.IsNullOrWhiteSpace(normalizedCode) && !productCodesInFile.Add(normalizedCode))
                    rowErrors.Add("ProductCode bi trung trong file.");

                if (!string.IsNullOrWhiteSpace(normalizedSlug) && !slugsInFile.Add(normalizedSlug))
                    rowErrors.Add("Slug bi trung trong file.");

                foreach (var variant in dto.Variants)
                {
                    var sku = variant.Sku?.Trim().ToUpperInvariant() ?? string.Empty;
                    if (!string.IsNullOrWhiteSpace(sku) && !skusInFile.Add(sku))
                        rowErrors.Add($"SKU {sku} bi trung trong file.");
                }

                var normalized = await NormalizeAndValidateAsync(dto, existing?.Id);
                if (normalized.Error is not null)
                    rowErrors.Add(normalized.Error);

                if (rowErrors.Count > 0)
                {
                    result.Errors.Add(new ProductExcelImportError(rowNumber, dto.ProductCode, string.Join(" | ", rowErrors.Distinct())));
                    continue;
                }

                var action = existing is null ? "create" : patchOnlyNonEmpty ? "patch" : "update";
                var defaultVariant = normalized.Variants.First(v => v.IsDefault);
                var totalStock = normalized.Variants.Where(v => IsActive(v.Status)).Sum(v => v.Stock);
                result.Items.Add(new ProductExcelImportPreviewItem
                {
                    Row = rowNumber,
                    ProductCode = normalized.ProductCode,
                    Name = normalized.Name,
                    Action = action,
                    CategoryId = dto.GetCategoryIdAsGuid(),
                    BrandId = dto.GetBrandIdAsGuid(),
                    Price = defaultVariant.Price,
                    OriginalPrice = defaultVariant.OriginalPrice,
                    Stock = totalStock,
                    Status = dto.Status,
                    Badge = dto.Badge ?? string.Empty
                });
                plans.Add(new ProductExcelImportPlan(rowNumber, normalized.ProductCode, dto));
                if (existing is null) result.Created++;
                else result.Updated++;
            }
            catch (Exception ex)
            {
                result.Errors.Add(new ProductExcelImportError(rowNumber, ProductExcelColumns.GetCell(row, headerMap, "ProductCode"), ex.Message));
            }
        }

        result.TotalRows = Math.Max(0, rows.Count - 1);
        result.ValidRows = plans.Count;
        result.SkippedRows = result.Errors.Count;
        return (result, plans);
    }

    private async Task<Product?> LoadProductForExcelImportAsync(string productCode)
    {
        var normalizedCode = Regex.Replace(productCode?.Trim() ?? string.Empty, @"\s+", " ").ToUpperInvariant();
        return await _context.Products
            .IgnoreQueryFilters()
            .Include(x => x.ProductImages)
            .Include(x => x.Specifications)
            .Include(x => x.ProductOptions).ThenInclude(o => o.Values)
            .Include(x => x.ProductVariants)
                .ThenInclude(v => v.VariantOptionValues)
                    .ThenInclude(vov => vov.ProductOptionValue)
            .FirstOrDefaultAsync(x => x.ProductCode == normalizedCode);
    }

    private async Task ApplyMinimalImportDefaultsAsync(ProductUpsertDto dto)
    {
            if (dto.GetCategoryIdAsGuid() == Guid.Empty)
        {
            var category = await _context.Categories
                .AsNoTracking()
                .Where(x => !x.IsDeleted)
                .OrderByDescending(x => x.Slug == "phu-kien-may-tinh")
                .ThenByDescending(x => x.Slug == "dung-cu-thiet-bi-khac")
                .ThenByDescending(x => x.Slug == "cap")
                .ThenBy(x => x.Name)
                .FirstOrDefaultAsync();
                dto.CategoryId = (category?.Id ?? Guid.Empty).ToString();
        }

            if (dto.GetBrandIdAsGuid() == Guid.Empty)
        {
            var brand = await _context.Brands
                .AsNoTracking()
                .Where(x => !x.IsDeleted)
                .OrderByDescending(x => x.Slug == "huy-phat")
                .ThenByDescending(x => x.Slug == "kingmaster")
                .ThenBy(x => x.Name)
                .FirstOrDefaultAsync();
                dto.BrandId = (brand?.Id ?? Guid.Empty).ToString();
        }

        dto.Status = string.IsNullOrWhiteSpace(dto.Status) ? "active" : dto.Status;
        dto.GalleryImages ??= new List<string>();
        dto.Specifications ??= new List<ProductSpecificationUpsertDto>();
        dto.Options ??= new List<ProductOptionUpsertDto>();
        dto.Variants ??= new List<ProductVariantUpsertDto>();
    }

    private static void ApplyExistingProductDefaults(ProductUpsertDto dto, Product existing, Dictionary<string, int> headerMap)
    {
        if (!ProductExcelColumns.HasHeader(headerMap, "Name") || string.IsNullOrWhiteSpace(dto.Name))
            dto.Name = existing.Name;
        if (!ProductExcelColumns.HasHeader(headerMap, "Slug") || string.IsNullOrWhiteSpace(dto.Slug))
            dto.Slug = existing.Slug;
        if (!ProductExcelColumns.HasHeader(headerMap, "Category") || dto.GetCategoryIdAsGuid() == Guid.Empty)
            dto.CategoryId = existing.CategoryId.ToString();
        if (!ProductExcelColumns.HasHeader(headerMap, "Brand") || dto.GetBrandIdAsGuid() == Guid.Empty)
            dto.BrandId = existing.BrandId.ToString();
        if (!ProductExcelColumns.HasHeader(headerMap, "Status") || string.IsNullOrWhiteSpace(dto.Status))
            dto.Status = existing.Status;
        if (!ProductExcelColumns.HasHeader(headerMap, "Badge"))
            dto.Badge = existing.Badge;
        if (!ProductExcelColumns.HasHeader(headerMap, "Image") || string.IsNullOrWhiteSpace(dto.Image))
            dto.Image = existing.Thumbnail;
        if (!ProductExcelColumns.HasHeader(headerMap, "GalleryImages") || dto.GalleryImages.Count == 0)
            dto.GalleryImages = existing.ProductImages.OrderByDescending(x => x.IsMain).ThenBy(x => x.CreatedAt).Select(x => x.ImageUrl).ToList();
        if (!ProductExcelColumns.HasHeader(headerMap, "ShortDescription"))
            dto.ShortDescription = existing.ShortDescription;
        if (!ProductExcelColumns.HasHeader(headerMap, "Description"))
            dto.Description = existing.Description;
        if (!ProductExcelColumns.HasHeader(headerMap, "OverviewHtml"))
            dto.OverviewHtml = existing.OverviewHtml;
        if (!ProductExcelColumns.HasHeader(headerMap, "OverviewJson"))
            dto.OverviewJson = existing.OverviewJson;
        if (!ProductExcelColumns.HasHeader(headerMap, "Rating"))
            dto.Rating = existing.Rating;
        if (!ProductExcelColumns.HasHeader(headerMap, "ReviewCount"))
            dto.ReviewCount = existing.ReviewCount;
        if (!ProductExcelColumns.HasHeader(headerMap, "SoldCount"))
            dto.SoldCount = existing.SoldCount;
        if (!ProductExcelColumns.HasHeader(headerMap, "SpecificationsJson") || dto.Specifications.Count == 0)
        {
            dto.Specifications = existing.Specifications.Select(x => new ProductSpecificationUpsertDto
            {
                GroupName = x.GroupName,
                Name = x.Name,
                Value = x.Value
            }).ToList();
        }
        if (!ProductExcelColumns.HasHeader(headerMap, "OptionsJson"))
        {
            dto.Options = existing.ProductOptions.Select(x => new ProductOptionUpsertDto
            {
                Name = x.Name,
                DisplayName = x.DisplayName,
                Values = x.Values.Select(v => new ProductOptionValueUpsertDto
                {
                    Value = v.Value,
                    DisplayValue = v.DisplayValue,
                    ColorCode = v.ColorCode
                }).ToList()
            }).ToList();
        }
        if (!ProductExcelColumns.HasHeader(headerMap, "VariantsJson"))
        {
            var simpleVariant = dto.Variants.FirstOrDefault(x => x.IsDefault) ?? dto.Variants.FirstOrDefault();
            dto.Variants = existing.ProductVariants.Select(v =>
            {
                var shouldApplySimpleColumns = v.IsDefault && simpleVariant is not null;
                return new ProductVariantUpsertDto
                {
                    Sku = v.Sku,
                    Price = shouldApplySimpleColumns && ProductExcelColumns.HasHeader(headerMap, "Price") ? simpleVariant!.Price : v.Price,
                    OriginalPrice = shouldApplySimpleColumns && ProductExcelColumns.HasHeader(headerMap, "OriginalPrice") ? simpleVariant!.OriginalPrice : v.OriginalPrice,
                    Stock = shouldApplySimpleColumns && ProductExcelColumns.HasHeader(headerMap, "Stock") ? simpleVariant!.Stock : v.Stock,
                    Image = v.Image,
                    IsDefault = v.IsDefault,
                    Status = v.Status,
                    OptionValues = v.VariantOptionValues.Select(vov => vov.ProductOptionValue.Value).ToList()
                };
            }).ToList();
        }
    }

    private static List<string> ValidateExcelRow(ProductUpsertDto dto, string rawStatus, List<string> row, Dictionary<string, int> headerMap)
    {
        var errors = new List<string>();
        if (string.IsNullOrWhiteSpace(dto.ProductCode))
            errors.Add("ProductCode khong duoc de trong.");
        if (string.IsNullOrWhiteSpace(dto.Name))
            errors.Add("Name khong duoc de trong.");
        if (dto.GetCategoryIdAsGuid() == Guid.Empty)
            errors.Add("Category khong ton tai. Hay dung slug, ten hoac id danh muc hop le.");
        if (dto.GetBrandIdAsGuid() == Guid.Empty)
            errors.Add("Brand khong ton tai. Hay dung slug, ten hoac id thuong hieu hop le.");

        var status = (rawStatus ?? dto.Status ?? string.Empty).Trim().ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(status) && status is not ("active" or "inactive" or "draft" or "archived"))
            errors.Add("Status chi duoc la active, inactive, draft hoac archived.");

        if (ProductExcelColumns.HasHeader(headerMap, "Price") && string.IsNullOrWhiteSpace(ProductExcelColumns.GetCell(row, headerMap, "Price")))
            errors.Add("Price co trong file thi khong duoc de trong.");
        if (ProductExcelColumns.HasHeader(headerMap, "Stock") && string.IsNullOrWhiteSpace(ProductExcelColumns.GetCell(row, headerMap, "Stock")))
            errors.Add("Stock co trong file thi khong duoc de trong.");

        var badge = NormalizeVietnamese(dto.Badge ?? string.Empty);
        if (!string.IsNullOrWhiteSpace(dto.Badge) && !badge.Contains("vat") && badge.Length > 80)
            errors.Add("Badge/VAT qua dai hoac khong hop le.");

        foreach (var variant in dto.Variants)
        {
            if (variant.Price < 0)
                errors.Add($"SKU {variant.Sku}: Price khong duoc am.");
            if (variant.OriginalPrice.HasValue && variant.OriginalPrice.Value < 0)
                errors.Add($"SKU {variant.Sku}: OriginalPrice khong duoc am.");
            if (variant.OriginalPrice.HasValue && variant.OriginalPrice.Value > 0 && variant.OriginalPrice.Value < variant.Price)
                errors.Add($"SKU {variant.Sku}: OriginalPrice khong nen nho hon Price.");
            if (variant.Stock < 0)
                errors.Add($"SKU {variant.Sku}: Stock khong duoc am.");
        }

        return errors;
    }

    private void AddExcelImportHistory(Product product, ProductImportSnapshot? before, string reason)
    {
        var defaultVariant = product.ProductVariants.OrderByDescending(x => x.IsDefault).FirstOrDefault();
        var newPrice = defaultVariant?.Price ?? product.Price;
        var newOriginalPrice = defaultVariant?.OriginalPrice ?? product.OriginalPrice;
        var oldPrice = before?.Price ?? 0;
        var oldOriginalPrice = before?.OriginalPrice;
        var stockDelta = product.Stock - (before?.Stock ?? 0);

        if (before is null || oldPrice != newPrice || oldOriginalPrice != newOriginalPrice || before.Badge != product.Badge)
        {
            _context.PriceChangeHistories.Add(new PriceChangeHistory
            {
                ProductId = product.Id,
                ProductVariantId = defaultVariant?.Id,
                ProductName = product.Name,
                VariantName = defaultVariant?.Name ?? product.Name,
                Sku = defaultVariant?.Sku ?? product.ProductCode,
                OldPrice = oldPrice,
                NewPrice = newPrice,
                OldOriginalPrice = oldOriginalPrice,
                NewOriginalPrice = newOriginalPrice,
                OldBadge = before?.Badge ?? string.Empty,
                NewBadge = product.Badge,
                DiscountPercent = newOriginalPrice.HasValue && newOriginalPrice.Value > newPrice
                    ? Math.Round((newOriginalPrice.Value - newPrice) / newOriginalPrice.Value * 100, 2)
                    : 0,
                Reason = reason,
                ChangedBy = User.Identity?.Name ?? "admin"
            });
        }

        if (before is null || stockDelta != 0)
        {
            _context.InventoryTransactions.Add(new InventoryTransaction
            {
                ProductId = product.Id,
                Quantity = stockDelta,
                Type = InventoryTransactionType.Adjustment,
                Note = $"{reason}: stock {(before?.Stock ?? 0)} -> {product.Stock}"
            });
        }
    }

    private async Task LogAdminSearchNoResultAsync(string rawQuery, ProductSearchQuery searchQuery)
    {
        var alreadyLoggedRecently = await _context.SearchQueryLogs
            .AnyAsync(x =>
                x.Scope == "admin" &&
                x.NormalizedQuery == searchQuery.Normalized &&
                x.CreatedAt >= DateTime.UtcNow.AddMinutes(-15));

        if (alreadyLoggedRecently)
            return;

        _context.SearchQueryLogs.Add(new SearchQueryLog
        {
            Query = rawQuery.Trim(),
            NormalizedQuery = searchQuery.Normalized,
            Scope = "admin",
            ResultCount = 0,
            SuggestedKeywords = string.Join(" | ", ProductSearchHelper.SuggestKeywords(searchQuery)),
            SuggestedProductIds = string.Empty,
            IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? string.Empty,
            UserAgent = Request.Headers["User-Agent"].ToString()
        });

        await _context.SaveChangesAsync();
    }

    private static List<string> SplitSearchList(string? value)
    {
        return (value ?? string.Empty)
            .Split('|', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(8)
            .ToList();
    }

    private Product CreateProductFromNormalized(ProductUpsertDto dto, NormalizedProduct normalized)
    {
        var totalStock = normalized.Variants
            .Where(v => IsActive(v.Status))
            .Sum(v => v.Stock);
        var defaultVariant = normalized.Variants.First(v => v.IsDefault);

        var product = new Product
        {
            Name = normalized.Name,
            Slug = string.IsNullOrWhiteSpace(dto.Slug)
                ? SlugHelper.Create(normalized.Name)
                : SlugHelper.Create(dto.Slug),
            ProductCode = normalized.ProductCode,
            ShortDescription = dto.ShortDescription ?? string.Empty,
            Price = defaultVariant.Price,
            OriginalPrice = defaultVariant.OriginalPrice,
            Stock = totalStock,
            Rating = dto.Rating,
            ReviewCount = dto.ReviewCount,
            SoldCount = dto.SoldCount,
            Badge = dto.Badge ?? string.Empty,
            Status = string.IsNullOrWhiteSpace(dto.Status) ? "active" : dto.Status.Trim(),
            Description = dto.Description ?? string.Empty,
            OverviewHtml = dto.OverviewHtml ?? string.Empty,
            OverviewJson = dto.OverviewJson ?? string.Empty,
            CategoryId = dto.GetCategoryIdAsGuid(),
            BrandId = dto.GetBrandIdAsGuid(),
            Thumbnail = !string.IsNullOrWhiteSpace(dto.Image) ? dto.Image.Trim() : normalized.GalleryImages.FirstOrDefault() ?? string.Empty,
            ProductImages = normalized.GalleryImages
                .Where(url => !string.IsNullOrWhiteSpace(url))
                .Select((url, index) => new ProductImage
                {
                    ImageUrl = url.Trim(),
                    IsMain = index == 0
                }).ToList(),
            Specifications = normalized.Specifications
                .Select(s => new ProductSpecification
                {
                    GroupName = s.GroupName,
                    Name = s.Name,
                    Value = s.Value
                }).ToList()
        };

        ApplyOptionsAndVariants(product, normalized.Options, normalized.Variants);
        _context.Products.Add(product);
        return product;
    }

    private async Task UpdateProductFromNormalized(Product product, ProductUpsertDto dto, NormalizedProduct normalized)
    {
        var totalStock = normalized.Variants.Where(v => IsActive(v.Status)).Sum(v => v.Stock);
        var defaultVariant = normalized.Variants.First(v => v.IsDefault);

        product.IsDeleted = false;
        product.Name = normalized.Name;
        product.Slug = string.IsNullOrWhiteSpace(dto.Slug) ? SlugHelper.Create(normalized.Name) : SlugHelper.Create(dto.Slug);
        product.ProductCode = normalized.ProductCode;
        product.ShortDescription = dto.ShortDescription ?? string.Empty;
        product.Thumbnail = !string.IsNullOrWhiteSpace(dto.Image) ? dto.Image.Trim() : normalized.GalleryImages.FirstOrDefault() ?? string.Empty;
        product.Price = defaultVariant.Price;
        product.OriginalPrice = defaultVariant.OriginalPrice;
        product.Rating = dto.Rating;
        product.ReviewCount = dto.ReviewCount;
        product.SoldCount = dto.SoldCount;
        product.Badge = dto.Badge ?? string.Empty;
        product.Stock = totalStock;
        product.Status = string.IsNullOrWhiteSpace(dto.Status) ? "active" : dto.Status.Trim();
        product.Description = dto.Description ?? string.Empty;
        product.OverviewHtml = dto.OverviewHtml ?? string.Empty;
        product.OverviewJson = dto.OverviewJson ?? string.Empty;
        product.CategoryId = dto.GetCategoryIdAsGuid();
        product.BrandId = dto.GetBrandIdAsGuid();
        product.UpdatedAt = DateTime.UtcNow;

        _context.ProductImages.RemoveRange(product.ProductImages);
        product.ProductImages = normalized.GalleryImages
            .Where(url => !string.IsNullOrWhiteSpace(url))
            .Select((url, index) => new ProductImage
            {
                ProductId = product.Id,
                ImageUrl = url.Trim(),
                IsMain = index == 0
            }).ToList();

        _context.RemoveRange(product.Specifications);
        product.Specifications.Clear();
        foreach (var s in normalized.Specifications)
        {
            product.Specifications.Add(new ProductSpecification
            {
                GroupName = s.GroupName,
                Name = s.Name,
                Value = s.Value
            });
        }

        _context.RemoveRange(product.ProductOptions.SelectMany(o => o.Values));
        _context.RemoveRange(product.ProductOptions);
        product.ProductOptions.Clear();

        foreach (var existingVariant in product.ProductVariants)
        {
            _context.RemoveRange(existingVariant.VariantOptionValues);
            existingVariant.VariantOptionValues.Clear();
        }

        var allValues = new Dictionary<string, ProductOptionValue>(StringComparer.OrdinalIgnoreCase);
        foreach (var optDto in normalized.Options)
        {
            var option = new ProductOption
            {
                Name = optDto.Name,
                DisplayName = optDto.DisplayName,
                Values = optDto.Values.Select(v => new ProductOptionValue
                {
                    Value = v.Value,
                    DisplayValue = v.DisplayValue,
                    ColorCode = v.ColorCode
                }).ToList()
            };

            foreach (var value in option.Values)
                allValues[value.Value] = value;

            product.ProductOptions.Add(option);
        }

        var matchedVariantIds = new HashSet<Guid>();
        foreach (var vDto in normalized.Variants)
        {
            ProductVariant? variant = null;
            if (vDto.Id != Guid.Empty)
            {
                variant = product.ProductVariants.FirstOrDefault(x => x.Id == vDto.Id);
            }

            if (variant == null && !string.IsNullOrWhiteSpace(vDto.Sku))
            {
                variant = product.ProductVariants.FirstOrDefault(x => x.Sku.Equals(vDto.Sku, StringComparison.OrdinalIgnoreCase));
            }

            if (variant == null)
            {
                variant = new ProductVariant
                {
                    Id = Guid.NewGuid(),
                    ProductId = product.Id
                };

                product.ProductVariants.Add(variant);
                _context.ProductVariants.Add(variant);
            }

            matchedVariantIds.Add(variant.Id);

            variant.Name = vDto.OptionValues.Any()
                ? $"{product.Name} - {string.Join(" / ", vDto.OptionValues)}"
                : product.Name;
            variant.Sku = vDto.Sku;
            variant.Price = vDto.Price;
            variant.OriginalPrice = vDto.OriginalPrice;
            variant.Stock = vDto.Stock;
            variant.Image = !string.IsNullOrWhiteSpace(vDto.Image)
                ? vDto.Image.Trim()
                : product.Thumbnail;
            variant.IsDefault = vDto.IsDefault;
            variant.Status = string.IsNullOrWhiteSpace(vDto.Status) ? "active" : vDto.Status;
            variant.UpdatedAt = DateTime.UtcNow;
            variant.VariantOptionValues = vDto.OptionValues
                .Where(allValues.ContainsKey)
                .Select(value => new ProductVariantOptionValue
                {
                    ProductOptionValue = allValues[value]
                })
                .ToList();
        }

        var oldVariants = product.ProductVariants
            .Where(v => !matchedVariantIds.Contains(v.Id))
            .ToList();

        foreach (var oldVariant in oldVariants)
        {
            var hasOrder = await _context.OrderItems.AnyAsync(x => x.ProductVariantId == oldVariant.Id);
            if (hasOrder)
            {
                oldVariant.Status = "inactive";
                oldVariant.VariantOptionValues.Clear();
                product.ProductVariants.Remove(oldVariant);
            }
            else
            {
                _context.ProductVariants.Remove(oldVariant);
            }
        }
    }

    private async Task<NormalizedProduct> NormalizeAndValidateAsync(ProductUpsertDto dto, Guid? productId = null)
    {
        var name = dto.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name))
            return new NormalizedProduct("Tên sản phẩm không được để trống.");

        var productCode = Regex.Replace(dto.ProductCode?.Trim() ?? string.Empty, @"\s+", " ").ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(productCode))
            return new NormalizedProduct("Mã sản phẩm không được để trống.");

        if (dto.GetCategoryIdAsGuid() == Guid.Empty || dto.GetBrandIdAsGuid() == Guid.Empty)
            return new NormalizedProduct("Vui lòng chọn danh mục và thương hiệu.");

        var options = NormalizeOptions(dto.Options);
        var variants = NormalizeVariants(dto.Variants);
        var slug = string.IsNullOrWhiteSpace(dto.Slug) ? SlugHelper.Create(name) : SlugHelper.Create(dto.Slug);

        if (await _context.Products.AnyAsync(x => x.ProductCode == productCode && (!productId.HasValue || x.Id != productId.Value)))
            return new NormalizedProduct("Mã sản phẩm đã tồn tại ở sản phẩm khác.");

        if (!string.IsNullOrWhiteSpace(slug) && await _context.Products.AnyAsync(x => x.Slug == slug && (!productId.HasValue || x.Id != productId.Value)))
            return new NormalizedProduct("Slug sản phẩm đã tồn tại, vui lòng đổi tên hoặc slug.");

        if (!variants.Any())
            return new NormalizedProduct("Sản phẩm phải có ít nhất một biến thể.");

        if (variants.Count(v => v.IsDefault) != 1)
            return new NormalizedProduct("Sản phẩm phải có đúng một biến thể mặc định.");

        var skuSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var variant in variants)
        {
            if (string.IsNullOrWhiteSpace(variant.Sku) || !skuSet.Add(variant.Sku))
                return new NormalizedProduct("SKU biến thể không được để trống hoặc trùng nhau.");

            if (variant.Price < 0 || variant.Stock < 0)
                return new NormalizedProduct("Giá và tồn kho biến thể không được nhỏ hơn 0.");
        }

        var existingSku = await _context.ProductVariants
            .AnyAsync(v => skuSet.Contains(v.Sku) && (!productId.HasValue || v.ProductId != productId.Value));

        if (existingSku)
            return new NormalizedProduct(productId.HasValue
                ? "Mã SKU đã tồn tại ở sản phẩm khác."
                : "Mã SKU đã tồn tại hệ thống.");

        var optionValueSet = options
            .SelectMany(o => o.Values.Select(v => v.Value))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        if (!options.Any())
        {
            if (variants.Count != 1)
                return new NormalizedProduct("Sản phẩm không phân loại chỉ được có một biến thể mặc định.");

            variants[0].IsDefault = true;
            variants[0].OptionValues.Clear();
        }
        else
        {
            if (options.Any(o => !o.Values.Any()))
                return new NormalizedProduct("Mỗi nhóm phân loại phải có ít nhất một giá trị.");

            if (optionValueSet.Count != options.Sum(o => o.Values.Count))
                return new NormalizedProduct("Giá trị phân loại không được trùng nhau trong cùng sản phẩm.");

            foreach (var variant in variants)
            {
                var values = variant.OptionValues
                    .Where(value => !string.IsNullOrWhiteSpace(value))
                    .Select(value => value.Trim())
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();

                if (values.Count != options.Count || values.Any(value => !optionValueSet.Contains(value)))
                    return new NormalizedProduct("Mỗi biến thể phải chọn đủ giá trị phân loại hợp lệ.");

                variant.OptionValues = values;
            }
        }

        return new NormalizedProduct(
            name,
            productCode,
            options,
            variants,
            NormalizeSpecifications(dto.Specifications),
            NormalizeGalleryImages(dto.Image, dto.GalleryImages));
    }

    private static List<ProductOptionUpsertDto> NormalizeOptions(List<ProductOptionUpsertDto>? options)
    {
        return (options ?? new List<ProductOptionUpsertDto>())
            .Select(option => new ProductOptionUpsertDto
            {
                Name = option.Name?.Trim() ?? string.Empty,
                DisplayName = string.IsNullOrWhiteSpace(option.DisplayName)
                    ? option.Name?.Trim() ?? string.Empty
                    : option.DisplayName.Trim(),
                Values = (option.Values ?? new List<ProductOptionValueUpsertDto>())
                    .Select(value => new ProductOptionValueUpsertDto
                    {
                        Value = value.Value?.Trim() ?? string.Empty,
                        DisplayValue = string.IsNullOrWhiteSpace(value.DisplayValue)
                            ? value.Value?.Trim() ?? string.Empty
                            : value.DisplayValue.Trim(),
                        ColorCode = string.IsNullOrWhiteSpace(value.ColorCode) ? null : value.ColorCode.Trim()
                    })
                    .Where(value => !string.IsNullOrWhiteSpace(value.Value))
                    .ToList()
            })
            .Where(option => !string.IsNullOrWhiteSpace(option.Name))
            .ToList();
    }

    private static List<ProductVariantUpsertDto> NormalizeVariants(List<ProductVariantUpsertDto>? variants)
    {
        return (variants ?? new List<ProductVariantUpsertDto>())
            .Select(variant => new ProductVariantUpsertDto
            {
                Id = variant.Id,
                Sku = Regex.Replace(variant.Sku?.Trim() ?? string.Empty, @"\s+", " ").ToUpperInvariant(),
                Price = variant.Price,
                OriginalPrice = variant.OriginalPrice,
                Stock = variant.Stock,
                Image = string.IsNullOrWhiteSpace(variant.Image) ? null : variant.Image.Trim(),
                IsDefault = variant.IsDefault,
                Status = string.IsNullOrWhiteSpace(variant.Status) ? "active" : variant.Status.Trim(),
                OptionValues = (variant.OptionValues ?? new List<string>())
                    .Where(value => !string.IsNullOrWhiteSpace(value))
                    .Select(value => value.Trim())
                    .ToList()
            })
            .ToList();
    }

    private static List<ProductSpecificationUpsertDto> NormalizeSpecifications(List<ProductSpecificationUpsertDto>? specifications)
    {
        return (specifications ?? new List<ProductSpecificationUpsertDto>())
            .Select(specification => new ProductSpecificationUpsertDto
            {
                GroupName = specification.GroupName?.Trim() ?? string.Empty,
                Name = specification.Name?.Trim() ?? string.Empty,
                Value = specification.Value?.Trim() ?? string.Empty
            })
            .Where(specification =>
                !string.IsNullOrWhiteSpace(specification.GroupName) ||
                !string.IsNullOrWhiteSpace(specification.Name) ||
                !string.IsNullOrWhiteSpace(specification.Value))
            .ToList();
    }

    private static List<string> NormalizeGalleryImages(string? mainImage, List<string>? galleryImages)
    {
        var images = new List<string>();

        if (!string.IsNullOrWhiteSpace(mainImage))
            images.Add(mainImage.Trim());

        images.AddRange((galleryImages ?? new List<string>())
            .Where(url => !string.IsNullOrWhiteSpace(url))
            .Select(url => url.Trim()));

        return images
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static AdminProductQualityItemDto BuildQualityItem(Product product)
    {
        var suggestedCategorySlug = SuggestCategorySlug(product.Name, product.ShortDescription, product.Specs, product.Description);
        var expectedSlug = SlugHelper.Create(product.Name);
        var parsedSpecCount = ParseLooseSpecifications(product.Specs)
            .Concat(ParseLooseSpecifications(product.ShortDescription))
            .GroupBy(x => x.Name, StringComparer.OrdinalIgnoreCase)
            .Count();
        var activeVariants = product.ProductVariants.Where(v => IsActive(v.Status)).ToList();
        var hasOneDefaultVariant = product.ProductVariants.Count(v => v.IsDefault) == 1;
        var normalizedProductCode = Regex.Replace(product.ProductCode?.Trim() ?? string.Empty, @"\s+", " ").ToUpperInvariant();
        var hasVariantDataIssue = !product.ProductVariants.Any() ||
            !hasOneDefaultVariant ||
            product.ProductVariants.Any(v =>
                string.IsNullOrWhiteSpace(v.Sku) ||
                v.Price <= 0 ||
                v.Stock < 0 ||
                (v.OriginalPrice.HasValue && v.OriginalPrice.Value > 0 && v.OriginalPrice.Value < v.Price));

        var item = new AdminProductQualityItemDto
        {
            Id = product.Id,
            Name = product.Name,
            ProductCode = product.ProductCode,
            Slug = product.Slug,
            CategorySlug = product.Category?.Slug ?? string.Empty,
            BrandSlug = product.Brand?.Slug ?? string.Empty,
            MissingImage = string.IsNullOrWhiteSpace(product.Thumbnail) && !product.ProductImages.Any(),
            MissingGallery = product.ProductImages.Count <= 1,
            MissingSpecs = !product.Specifications.Any() && string.IsNullOrWhiteSpace(product.Specs) && string.IsNullOrWhiteSpace(product.ShortDescription),
            MissingStructuredSpecs = !product.Specifications.Any() && parsedSpecCount > 0,
            MissingDescription = IsWeakHtmlContent(product.Description),
            MissingDescriptionSections = !IsWeakHtmlContent(product.Description) && !HasProductDescriptionSections(product.Description),
            MissingVariant = !product.ProductVariants.Any(),
            MissingProductCode = string.IsNullOrWhiteSpace(product.ProductCode),
            InvalidSku = product.ProductVariants.Any(v => string.IsNullOrWhiteSpace(v.Sku)) ||
                string.IsNullOrWhiteSpace(product.ProductCode) ||
                (!string.IsNullOrWhiteSpace(normalizedProductCode) && product.ProductVariants.Any(v => !v.Sku.Contains(normalizedProductCode, StringComparison.OrdinalIgnoreCase))),
            InvalidVariantData = hasVariantDataIssue || (activeVariants.Count > 0 && activeVariants.All(v => v.Stock == 0)),
            InvalidSlug = string.IsNullOrWhiteSpace(product.Slug) || product.Slug != expectedSlug,
            SuspiciousCategory = !string.IsNullOrWhiteSpace(suggestedCategorySlug) &&
                !string.Equals(product.Category?.Slug, suggestedCategorySlug, StringComparison.OrdinalIgnoreCase),
            SuggestedCategorySlug = suggestedCategorySlug,
            ParsedSpecCount = product.Specifications.Count > 0 ? product.Specifications.Count : parsedSpecCount
        };

        item.IssueCodes = BuildQualityIssueCodes(item);
        item.Issues = item.IssueCodes.Select(code => BuildQualityIssueMessage(code, item)).ToList();
        return item;
    }

    private AdminProductDataNormalizeItemDto NormalizeProductInMemory(
        Product product,
        List<Category> categories,
        AdminProductDataNormalizeRequest request)
    {
        var changedFields = new List<string>();
        var before = BuildQualityItem(product);

        void Change(string field, Action action)
        {
            changedFields.Add(field);
            if (!request.DryRun)
                action();
        }

        var normalizedName = Regex.Replace(product.Name ?? string.Empty, @"\s+", " ").Trim();
        if (!string.IsNullOrWhiteSpace(normalizedName) && normalizedName != product.Name)
            Change("Name", () => product.Name = normalizedName);

        var expectedSlug = SlugHelper.Create(normalizedName);
        if (string.IsNullOrWhiteSpace(product.Slug) || product.Slug != expectedSlug)
            Change("Slug", () => product.Slug = expectedSlug);

        var suggestedCode = BuildProductCode(product);
        if (string.IsNullOrWhiteSpace(product.ProductCode))
            Change("ProductCode", () => product.ProductCode = suggestedCode);
        else
        {
            var normalizedCode = Regex.Replace(product.ProductCode.Trim(), @"\s+", " ").ToUpperInvariant();
            if (normalizedCode != product.ProductCode)
                Change("ProductCode", () => product.ProductCode = normalizedCode);
        }

        var mainImage = FirstNonEmpty(product.Thumbnail, product.ProductImages.OrderByDescending(x => x.IsMain).Select(x => x.ImageUrl).FirstOrDefault());
        if (!string.IsNullOrWhiteSpace(mainImage) && string.IsNullOrWhiteSpace(product.Thumbnail))
            Change("Thumbnail", () => product.Thumbnail = mainImage);

        if (!string.IsNullOrWhiteSpace(product.Thumbnail) && !product.ProductImages.Any(x => string.Equals(x.ImageUrl, product.Thumbnail, StringComparison.OrdinalIgnoreCase)))
        {
            Change("ProductImages", () => product.ProductImages.Add(new ProductImage
            {
                ProductId = product.Id,
                ImageUrl = product.Thumbnail,
                IsMain = true
            }));
        }

        var parsedSpecs = product.Specifications.Any()
            ? new List<ProductSpecificationUpsertDto>()
            : ParseLooseSpecifications(product.Specs)
                .Concat(ParseLooseSpecifications(product.ShortDescription))
                .GroupBy(x => x.Name, StringComparer.OrdinalIgnoreCase)
                .Select(x => x.First())
                .Take(36)
                .ToList();

        if (parsedSpecs.Count > 0)
        {
            Change("Specifications", () =>
            {
                foreach (var spec in parsedSpecs)
                {
                    product.Specifications.Add(new ProductSpecification
                    {
                        ProductId = product.Id,
                        GroupName = string.IsNullOrWhiteSpace(spec.GroupName) ? "Thông số kỹ thuật" : spec.GroupName,
                        Name = spec.Name,
                        Value = spec.Value
                    });
                }
            });
        }

        if (string.IsNullOrWhiteSpace(product.ShortDescription) && product.Specifications.Any())
        {
            var compactSpecs = product.Specifications
                .Where(x => !string.IsNullOrWhiteSpace(x.Name) && !string.IsNullOrWhiteSpace(x.Value))
                .Take(4)
                .Select(x => $"{x.Name}: {x.Value}");
            Change("ShortDescription", () => product.ShortDescription = string.Join(" | ", compactSpecs));
        }

        if (!product.ProductVariants.Any())
        {
            Change("ProductVariants", () =>
            {
                product.ProductVariants.Add(new ProductVariant
                {
                    ProductId = product.Id,
                    Name = "Mặc định",
                    Sku = FirstNonEmpty(product.ProductCode, suggestedCode) + "-DEFAULT",
                    Price = product.Price,
                    OriginalPrice = product.OriginalPrice,
                    Stock = Math.Max(0, product.Stock),
                    Image = product.Thumbnail,
                    IsDefault = true,
                    Status = NormalizeProductStatus(product.Status)
                });
            });
        }

        foreach (var option in product.ProductOptions)
        {
            var normalizedOptionLabel = DetectVariantOptionLabel(option, product);
            if (!string.IsNullOrWhiteSpace(normalizedOptionLabel) &&
                (!string.Equals(option.Name, normalizedOptionLabel, StringComparison.OrdinalIgnoreCase) ||
                 !string.Equals(option.DisplayName, normalizedOptionLabel, StringComparison.OrdinalIgnoreCase)))
            {
                Change($"Option:{option.Name}", () =>
                {
                    option.Name = normalizedOptionLabel;
                    option.DisplayName = normalizedOptionLabel;
                });
            }
        }

        if (request.ApplySuggestedCategory)
        {
            var suggestedSlug = SuggestCategorySlug(product.Name, product.ShortDescription, product.Specs, product.Description);
            var category = categories.FirstOrDefault(x => string.Equals(x.Slug, suggestedSlug, StringComparison.OrdinalIgnoreCase));
            if (category is not null && category.Id != product.CategoryId)
                Change("CategoryId", () => product.CategoryId = category.Id);
        }

        if (!request.DryRun && changedFields.Count > 0)
            product.UpdatedAt = DateTime.UtcNow;

        var after = request.DryRun ? before : BuildQualityItem(product);
        return new AdminProductDataNormalizeItemDto
        {
            Id = product.Id,
            Name = product.Name,
            ProductCode = product.ProductCode,
            BeforeScore = before.QualityScore,
            AfterScore = after.QualityScore,
            SuggestedCategorySlug = before.SuggestedCategorySlug,
            ChangedFields = changedFields.Distinct(StringComparer.OrdinalIgnoreCase).ToList(),
            IssuesBefore = before.Issues
        };
    }

    private static List<string> BuildQualityIssueCodes(AdminProductQualityItemDto item)
    {
        var codes = new List<string>();
        if (item.MissingImage) codes.Add("missing_image");
        if (item.MissingGallery) codes.Add("missing_gallery");
        if (item.MissingProductCode) codes.Add("missing_product_code");
        if (item.MissingSpecs) codes.Add("missing_specs");
        if (item.MissingStructuredSpecs) codes.Add("missing_structured_specs");
        if (item.MissingDescription) codes.Add("missing_description");
        if (item.MissingDescriptionSections) codes.Add("missing_description_sections");
        if (item.MissingVariant) codes.Add("missing_variant");
        if (item.InvalidSku) codes.Add("invalid_sku");
        if (item.InvalidVariantData) codes.Add("invalid_variant_data");
        if (item.InvalidSlug) codes.Add("invalid_slug");
        if (item.SuspiciousCategory) codes.Add("suspicious_category");
        return codes.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
    }

    private static string BuildQualityIssueMessage(string code, AdminProductQualityItemDto item)
    {
        return code switch
        {
            "missing_image" => "Thiếu ảnh chính",
            "missing_gallery" => "Thiếu gallery ảnh",
            "missing_product_code" => "Thiếu mã sản phẩm",
            "missing_specs" => "Thiếu thông số",
            "missing_structured_specs" => "Có thông số dạng HTML/text nhưng chưa tách key/value",
            "missing_description" => "Thiếu mô tả",
            "missing_description_sections" => "Mô tả chưa tạo nhóm mô tả, tính năng, ghi chú",
            "missing_variant" => "Thiếu biến thể",
            "invalid_sku" => "Thiếu hoặc sai SKU/ProductCode",
            "invalid_variant_data" => "Biến thể thiếu SKU, giá, kho hoặc default variant",
            "invalid_slug" => "Slug chưa chuẩn theo tên",
            "suspicious_category" => $"Danh mục có thể chưa đúng, gợi ý: {item.SuggestedCategorySlug}",
            _ => code
        };
    }

    private static string GetQualityIssueLabel(string code)
    {
        return code switch
        {
            "missing_image" => "Thiếu ảnh chính",
            "missing_gallery" => "Thiếu gallery",
            "missing_product_code" => "Thiếu mã sản phẩm",
            "missing_specs" => "Thiếu thông số",
            "missing_structured_specs" => "Chưa tách key/value",
            "missing_description" => "Thiếu mô tả",
            "missing_description_sections" => "Mô tả chưa chuẩn nhóm",
            "missing_variant" => "Thiếu biến thể",
            "invalid_sku" => "Sai SKU/ProductCode",
            "invalid_variant_data" => "Lỗi giá/kho/variant",
            "invalid_slug" => "Slug chưa chuẩn",
            "suspicious_category" => "Nghi sai danh mục",
            _ => code
        };
    }

    private static List<string> BuildQualityIssues(AdminProductQualityItemDto item)
    {
        var issues = new List<string>();
        if (item.MissingImage) issues.Add("Thiếu ảnh chính");
        if (item.MissingGallery) issues.Add("Thiếu gallery ảnh");
        if (item.MissingSpecs) issues.Add("Thiếu thông số");
        if (item.MissingStructuredSpecs) issues.Add("Có thông số dạng HTML/text nhưng chưa tách key/value");
        if (item.MissingDescription) issues.Add("Thiếu mô tả");
        if (item.MissingVariant) issues.Add("Thiếu biến thể");
        if (item.InvalidSku) issues.Add("Thiếu hoặc sai SKU/ProductCode");
        if (item.InvalidSlug) issues.Add("Slug chưa chuẩn theo tên");
        if (item.SuspiciousCategory) issues.Add($"Danh mục có thể chưa đúng, gợi ý: {item.SuggestedCategorySlug}");
        return issues;
    }

    private static bool IsWeakHtmlContent(string? html)
    {
        var text = StripHtml(html ?? string.Empty);
        return text.Length < 30;
    }

    private static bool HasProductDescriptionSections(string? html)
    {
        var rawHtml = html ?? string.Empty;
        var normalized = NormalizeVietnamese(StripHtml(rawHtml));
        if (string.IsNullOrWhiteSpace(normalized))
            return false;

        var hasDescription = normalized.Contains("mo ta san pham") || normalized.Contains("product description");
        var hasFeature = normalized.Contains("tinh nang san pham") || normalized.Contains("product features") || normalized.Contains("tinh nang");
        var hasListContent = Regex.IsMatch(rawHtml, @"<li[\s>]", RegexOptions.IgnoreCase);
        return hasDescription && hasFeature && hasListContent;
    }

    private static List<ProductSpecificationUpsertDto> ParseLooseSpecifications(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return new List<ProductSpecificationUpsertDto>();

        var source = WebUtility.HtmlDecode(value)
            .Replace("&nbsp;", " ", StringComparison.OrdinalIgnoreCase);

        source = Regex.Replace(source, @"<style[\s\S]*?</style>|<script[\s\S]*?</script>", " ", RegexOptions.IgnoreCase);
        source = Regex.Replace(source, @"</t[dh]>\s*<t[dh][^>]*>", "|", RegexOptions.IgnoreCase);
        source = Regex.Replace(source, @"</tr>\s*<tr[^>]*>", "\n", RegexOptions.IgnoreCase);
        source = Regex.Replace(source, @"<br\s*/?>|</p>|</li>", "\n", RegexOptions.IgnoreCase);
        source = Regex.Replace(source, @"<[^>]+>", " ", RegexOptions.IgnoreCase);

        return source
            .Split(new[] { "\n", "\r", "|" }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .SelectMany(line => line.Contains(':') ? new[] { line } : line.Split("  ", StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            .Select(ParseLooseSpecLine)
            .Where(spec => spec is not null)
            .Cast<ProductSpecificationUpsertDto>()
            .GroupBy(spec => spec.Name, StringComparer.OrdinalIgnoreCase)
            .Select(group => group.First())
            .ToList();
    }

    private static ProductSpecificationUpsertDto? ParseLooseSpecLine(string line)
    {
        var clean = Regex.Replace(line ?? string.Empty, @"\s+", " ").Trim(' ', '-', '|');
        if (clean.Length < 3 || clean.Length > 320)
            return null;

        var separator = clean.IndexOf(':');
        if (separator <= 0)
            separator = clean.IndexOf(" - ", StringComparison.Ordinal);
        if (separator <= 0 || separator > 70 || separator >= clean.Length - 1)
            return null;

        var name = NormalizeSpecLabel(clean[..separator]);
        var value = clean[(separator + 1)..].Trim(' ', '-', ':', '|');
        if (name.Length < 2 || value.Length < 1)
            return null;

        var ignored = new[] { "gia", "price", "mua hang", "so luong", "thong so ky thuat", "mo ta san pham" };
        var normalizedName = NormalizeVietnamese(name);
        if (ignored.Any(normalizedName.Contains))
            return null;

        return new ProductSpecificationUpsertDto
        {
            GroupName = "Thông số kỹ thuật",
            Name = name,
            Value = NormalizeSpecValue(value)
        };
    }

    private static string NormalizeSpecLabel(string value)
    {
        var label = Regex.Replace(StripHtml(value), @"\s+", " ").Trim(' ', ':', '-', '|');
        var normalized = NormalizeVietnamese(label);
        return normalized switch
        {
            "ma san pham" or "ma" or "sku" => "Mã sản phẩm",
            "thuong hieu" or "brand" => "Thương hiệu",
            "mau sac" or "color" or "colour" => "Màu sắc",
            "kich thuoc" or "size" => "Kích thước",
            "ket noi" or "connection" => "Kết nối",
            "chieu dai" or "length" => "Chiều dài",
            "chat lieu" or "material" => "Chất liệu",
            "bao hanh" or "warranty" => "Bảo hành",
            _ => label
        };
    }

    private static string NormalizeSpecValue(string value)
    {
        var text = Regex.Replace(StripHtml(value), @"\s+", " ").Trim();
        text = Regex.Replace(text, @"\bmale\b", "M", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        text = Regex.Replace(text, @"\bfemale\b", "F", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        text = Regex.Replace(text, @"\bđực\b", "M", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        text = Regex.Replace(text, @"\bcái\b", "F", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        return text.Length > 260 ? text[..260].Trim() : text;
    }

    private static string StripHtml(string value)
    {
        var text = Regex.Replace(value ?? string.Empty, @"<[^>]+>", " ");
        text = WebUtility.HtmlDecode(text);
        return Regex.Replace(text, @"\s+", " ").Trim();
    }

    private static string DetectVariantOptionLabel(ProductOption option, Product product)
    {
        var text = NormalizeVietnamese($"{option.Name} {option.DisplayName} {string.Join(" ", option.Values.Select(x => x.Value + " " + x.DisplayValue))}");
        var productText = NormalizeVietnamese($"{product.Name} {product.ShortDescription} {product.Specs}");

        var sizeWords = new[] { "size", "kich thuoc", "chieu dai", "length", "met", "meter", "cm", "mm", "1m", "2m", "3m", "5m", "10m" };
        var colorWords = new[] { "mau", "color", "den", "trang", "do", "xanh", "hong", "bac", "vang", "gray", "black", "white", "red", "blue", "pink" };

        if (sizeWords.Any(text.Contains) || (productText.Contains("chieu dai") && Regex.IsMatch(text, @"\b\d+\s*m\b", RegexOptions.IgnoreCase)))
            return "Kích thước";

        if (colorWords.Any(text.Contains))
            return "Màu sắc";

        return string.Empty;
    }

    private static void ApplyOptionsAndVariants(
        Product product,
        List<ProductOptionUpsertDto> options,
        List<ProductVariantUpsertDto> variants)
    {
        var allValues = new Dictionary<string, ProductOptionValue>(StringComparer.OrdinalIgnoreCase);

        foreach (var optDto in options)
        {
            var option = new ProductOption
            {
                Name = optDto.Name,
                DisplayName = optDto.DisplayName,
                Values = optDto.Values.Select(v => new ProductOptionValue
                {
                    Value = v.Value,
                    DisplayValue = v.DisplayValue,
                    ColorCode = v.ColorCode
                }).ToList()
            };

            foreach (var value in option.Values)
                allValues[value.Value] = value;

            product.ProductOptions.Add(option);
        }

        foreach (var vDto in variants)
        {
            var optionValues = vDto.OptionValues ?? new List<string>();
            var variantImage = !string.IsNullOrWhiteSpace(vDto.Image)
                ? vDto.Image.Trim()
                : product.Thumbnail;

            var variant = new ProductVariant
            {
                Sku = vDto.Sku,
                Name = optionValues.Any()
                    ? $"{product.Name} - {string.Join(" / ", optionValues)}"
                    : product.Name,
                Price = vDto.Price,
                OriginalPrice = vDto.OriginalPrice,
                Stock = vDto.Stock,
                Image = variantImage,
                IsDefault = vDto.IsDefault,
                Status = vDto.Status,
                VariantOptionValues = optionValues
                    .Where(allValues.ContainsKey)
                    .Select(value => new ProductVariantOptionValue
                    {
                        ProductOptionValue = allValues[value]
                    })
                    .ToList()
            };

            product.ProductVariants.Add(variant);
        }
    }

    private static bool IsActive(string? status)
    {
        return string.Equals(status, "active", StringComparison.OrdinalIgnoreCase);
    }

    private static Dictionary<string, string> BuildProductExcelValues(Product product)
    {
        return new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["ProductCode"] = product.ProductCode,
            ["Name"] = product.Name,
            ["Slug"] = product.Slug,
            ["Category"] = product.Category?.Slug ?? product.CategoryId.ToString(),
            ["Brand"] = product.Brand?.Slug ?? product.BrandId.ToString(),
            ["Price"] = FormatExcelDecimal(product.Price),
            ["OriginalPrice"] = product.OriginalPrice.HasValue ? FormatExcelDecimal(product.OriginalPrice.Value) : string.Empty,
            ["Stock"] = product.Stock.ToString(CultureInfo.InvariantCulture),
            ["Status"] = product.Status,
            ["Badge"] = product.Badge,
            ["Image"] = product.Thumbnail,
            ["GalleryImages"] = string.Join(" | ", product.ProductImages.OrderByDescending(x => x.IsMain).ThenBy(x => x.CreatedAt).Select(x => x.ImageUrl)),
            ["ShortDescription"] = product.ShortDescription,
            ["Description"] = product.Description,
            ["OverviewHtml"] = product.OverviewHtml,
            ["OverviewJson"] = product.OverviewJson,
            ["Rating"] = product.Rating.HasValue ? FormatExcelDecimal(product.Rating.Value) : string.Empty,
            ["ReviewCount"] = product.ReviewCount.ToString(CultureInfo.InvariantCulture),
            ["SoldCount"] = product.SoldCount.ToString(CultureInfo.InvariantCulture),
            ["SpecificationsJson"] = JsonSerializer.Serialize(product.Specifications.Select(x => new ProductSpecificationUpsertDto
            {
                GroupName = x.GroupName,
                Name = x.Name,
                Value = x.Value
            })),
            ["OptionsJson"] = JsonSerializer.Serialize(product.ProductOptions.Select(x => new ProductOptionUpsertDto
            {
                Name = x.Name,
                DisplayName = x.DisplayName,
                Values = x.Values.Select(v => new ProductOptionValueUpsertDto
                {
                    Value = v.Value,
                    DisplayValue = v.DisplayValue,
                    ColorCode = v.ColorCode
                }).ToList()
            })),
            ["VariantsJson"] = JsonSerializer.Serialize(product.ProductVariants.Select(x => new ProductVariantUpsertDto
            {
                Sku = x.Sku,
                Price = NormalizeExcelDecimal(x.Price),
                OriginalPrice = x.OriginalPrice.HasValue ? NormalizeExcelDecimal(x.OriginalPrice.Value) : null,
                Stock = x.Stock,
                Image = x.Image,
                IsDefault = x.IsDefault,
                Status = x.Status,
                OptionValues = x.VariantOptionValues.Select(vov => vov.ProductOptionValue.Value).ToList()
            }))
        };
    }

    private static string FormatExcelDecimal(decimal value)
    {
        return NormalizeExcelDecimal(value).ToString("0.##", CultureInfo.InvariantCulture);
    }

    private static decimal NormalizeExcelDecimal(decimal value)
    {
        return decimal.Round(value, 2, MidpointRounding.AwayFromZero);
    }

    private static decimal ApplyPercentDiscount(decimal originalPrice, decimal percent)
    {
        var discounted = originalPrice * (100 - percent) / 100;
        return Math.Max(0, Math.Round(discounted, 0, MidpointRounding.AwayFromZero));
    }

    private static string JoinIds(IEnumerable<Guid> ids)
    {
        return string.Join(",", ids.Where(id => id != Guid.Empty).Distinct());
    }

    private static ProductResponseDto ToDto(Product product)
    {
        var isSale = product.OriginalPrice.HasValue && product.OriginalPrice > product.Price;
        var discountPercent = isSale
            ? (int)Math.Round((product.OriginalPrice!.Value - product.Price) / product.OriginalPrice.Value * 100)
            : 0;

        return new ProductResponseDto
        {
            Id = product.Id,
            Name = product.Name,
            Slug = product.Slug,
            ProductCode = product.ProductCode,
            Brand = product.Brand?.Name ?? string.Empty,
            BrandSlug = product.Brand?.Slug ?? string.Empty,
            BrandId = product.BrandId,
            Category = product.Category?.Name ?? string.Empty,
            CategorySlug = product.Category?.Slug ?? string.Empty,
            CategoryId = product.CategoryId,
            ShortDescription = product.ShortDescription,
            Description = product.Description,
            OverviewHtml = product.OverviewHtml,
            OverviewJson = product.OverviewJson,
            Image = product.Thumbnail,
            Price = product.Price,
            OriginalPrice = product.OriginalPrice,
            Rating = product.Rating,
            ReviewCount = product.ReviewCount,
            SoldCount = product.SoldCount,
            Badge = product.Badge,
            IsSale = isSale,
            DiscountPercent = discountPercent,
            Stock = product.Stock,
            Status = product.Status,
            Thumbnail = product.Thumbnail,
            GalleryImages = product.ProductImages
                .OrderByDescending(x => x.IsMain)
                .ThenBy(x => x.CreatedAt)
                .Select(x => x.ImageUrl)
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

    public sealed class ProductImportUrlRequest
    {
        public string Url { get; set; } = string.Empty;
    }

    public sealed class ProductQuickEditDto
    {
        public string Name { get; set; } = string.Empty;
        public string ProductCode { get; set; } = string.Empty;
        public string Sku { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public decimal? OriginalPrice { get; set; }
        public List<ProductQuickEditVariantDto> Variants { get; set; } = new();
    }

    public sealed class ProductQuickEditVariantDto
    {
        public Guid? Id { get; set; }
        public string Sku { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public decimal? OriginalPrice { get; set; }
    }

    public sealed class ProductImportPreviewDto
    {
        public string Name { get; set; } = string.Empty;
        public string ShortDescription { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public List<ProductSpecificationUpsertDto> Specifications { get; set; } = new();
    }

    public sealed class ProductExcelImportResult
    {
        public int TotalRows { get; set; }
        public int ValidRows { get; set; }
        public int Created { get; set; }
        public int Updated { get; set; }
        public int SkippedRows { get; set; }
        public bool DryRun { get; set; }
        public string BatchId { get; set; } = string.Empty;
        public string Mode { get; set; } = "upsert";
        public List<ProductExcelImportError> Errors { get; set; } = new();
        public List<ProductExcelImportPreviewItem> Items { get; set; } = new();
    }

    public sealed record ProductExcelImportError(int Row, string ProductCode, string Message);

    public sealed class ProductExcelImportPreviewItem
    {
        public int Row { get; set; }
        public string ProductCode { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty;
        public Guid CategoryId { get; set; }
        public Guid BrandId { get; set; }
        public decimal Price { get; set; }
        public decimal? OriginalPrice { get; set; }
        public int Stock { get; set; }
        public string Status { get; set; } = string.Empty;
        public string Badge { get; set; } = string.Empty;
    }

    public sealed class ProductExcelImportBatchDto
    {
        public string BatchId { get; set; } = string.Empty;
        public string ChangedBy { get; set; } = string.Empty;
        public DateTime ImportedAt { get; set; }
        public int Created { get; set; }
        public int Updated { get; set; }
        public int PriceChanges { get; set; }
        public bool RolledBack { get; set; }
        public List<ProductExcelImportBatchItemDto> Items { get; set; } = new();
    }

    public sealed class ProductExcelImportBatchItemDto
    {
        public Guid ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string Sku { get; set; } = string.Empty;
        public decimal OldPrice { get; set; }
        public decimal NewPrice { get; set; }
        public decimal? OldOriginalPrice { get; set; }
        public decimal? NewOriginalPrice { get; set; }
        public string OldBadge { get; set; } = string.Empty;
        public string NewBadge { get; set; } = string.Empty;
    }

    public sealed class ProductExcelImportRollbackResultDto
    {
        public string BatchId { get; set; } = string.Empty;
        public int RolledBackProducts { get; set; }
        public int ReversedStockTransactions { get; set; }
    }

    private sealed record ProductExcelImportPlan(int Row, string ProductCode, ProductUpsertDto Dto);

    private sealed record ProductImportSnapshot(decimal Price, decimal? OriginalPrice, int Stock, string Badge)
    {
        public static ProductImportSnapshot From(Product product)
        {
            var defaultVariant = product.ProductVariants.OrderByDescending(x => x.IsDefault).FirstOrDefault();
            return new ProductImportSnapshot(
                defaultVariant?.Price ?? product.Price,
                defaultVariant?.OriginalPrice ?? product.OriginalPrice,
                product.Stock,
                product.Badge);
        }
    }

    public sealed class AdminProductBulkUpdateRequest
    {
        public List<Guid> ProductIds { get; set; } = new();
        public decimal? Price { get; set; }
        public decimal? OriginalPrice { get; set; }
        public int? Stock { get; set; }
        public string? Status { get; set; }
        public string? Badge { get; set; }
        public bool? HasVat { get; set; }
        public Guid? CategoryId { get; set; }
        public Guid? BrandId { get; set; }
        public string? Reason { get; set; }
    }

    public sealed class AdminProductBulkUpdateResultDto
    {
        public int Requested { get; set; }
        public int Updated { get; set; }
        public int NotFound { get; set; }
    }

    public sealed class AdminProductSearchResultDto
    {
        public string Query { get; set; } = string.Empty;
        public string NormalizedQuery { get; set; } = string.Empty;
        public int Total { get; set; }
        public List<string> SuggestedKeywords { get; set; } = new();
        public List<ProductResponseDto> Data { get; set; } = new();
    }

    public sealed class AdminProductSearchLogDto
    {
        public string Query { get; set; } = string.Empty;
        public string NormalizedQuery { get; set; } = string.Empty;
        public string Scope { get; set; } = string.Empty;
        public int Count { get; set; }
        public DateTime LatestAt { get; set; }
        public List<string> SuggestedKeywords { get; set; } = new();
        public List<string> SuggestedProductIds { get; set; } = new();
    }

    public sealed class AdminProductQualityReportDto
    {
        public int Total { get; set; }
        public int NeedAttention { get; set; }
        public int AverageQualityScore { get; set; }
        public List<AdminProductQualityIssueSummaryDto> IssueSummary { get; set; } = new();
        public List<AdminProductQualityItemDto> Items { get; set; } = new();
    }

    public sealed class AdminProductQualityIssueSummaryDto
    {
        public string Code { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    public sealed class AdminProductQualityItemDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string ProductCode { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string CategorySlug { get; set; } = string.Empty;
        public string BrandSlug { get; set; } = string.Empty;
        public bool MissingImage { get; set; }
        public bool MissingGallery { get; set; }
        public bool MissingSpecs { get; set; }
        public bool MissingStructuredSpecs { get; set; }
        public bool MissingDescription { get; set; }
        public bool MissingDescriptionSections { get; set; }
        public bool MissingVariant { get; set; }
        public bool MissingProductCode { get; set; }
        public bool InvalidSku { get; set; }
        public bool InvalidVariantData { get; set; }
        public bool InvalidSlug { get; set; }
        public bool SuspiciousCategory { get; set; }
        public string SuggestedCategorySlug { get; set; } = string.Empty;
        public int ParsedSpecCount { get; set; }
        public List<string> Issues { get; set; } = new();
        public List<string> IssueCodes { get; set; } = new();
        public bool HasIssue => Issues.Count > 0;
        public int Score => IssueCodes.Count > 0 ? IssueCodes.Count : Issues.Count;
        public int QualityScore => Math.Max(0, 100 - Score * 10);
    }

    public sealed class AdminProductDataNormalizeRequest
    {
        public List<Guid> ProductIds { get; set; } = new();
        public bool DryRun { get; set; } = true;
        public bool ApplySuggestedCategory { get; set; }
    }

    public sealed class AdminProductDataNormalizeResultDto
    {
        public bool DryRun { get; set; }
        public int Requested { get; set; }
        public int Changed { get; set; }
        public int Unchanged { get; set; }
        public int NotFound { get; set; }
        public List<AdminProductDataNormalizeItemDto> Items { get; set; } = new();
    }

    public sealed class AdminProductDataNormalizeItemDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string ProductCode { get; set; } = string.Empty;
        public int BeforeScore { get; set; }
        public int AfterScore { get; set; }
        public string SuggestedCategorySlug { get; set; } = string.Empty;
        public List<string> ChangedFields { get; set; } = new();
        public List<string> IssuesBefore { get; set; } = new();
    }

    public sealed class AdminProductCategorySuggestionRequest
    {
        public string Name { get; set; } = string.Empty;
        public string Specs { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
    }

    public sealed class AdminProductCategorySuggestionDto
    {
        public Guid? CategoryId { get; set; }
        public string CategorySlug { get; set; } = string.Empty;
        public string CategoryName { get; set; } = string.Empty;
    }

    public sealed class AdminProductCodeSuggestionRequest
    {
        public List<Guid> ProductIds { get; set; } = new();
    }

    public sealed class AdminProductCodeSuggestionDto
    {
        public Guid ProductId { get; set; }
        public string CurrentProductCode { get; set; } = string.Empty;
        public string SuggestedProductCode { get; set; } = string.Empty;
        public List<AdminVariantSkuSuggestionDto> VariantSkus { get; set; } = new();
    }

    public sealed class AdminVariantSkuSuggestionDto
    {
        public Guid VariantId { get; set; }
        public string CurrentSku { get; set; } = string.Empty;
        public string SuggestedSku { get; set; } = string.Empty;
    }

    private static string SuggestCategorySlug(params string[] values)
    {
        var text = NormalizeVietnamese(string.Join(" ", values));
        var rules = new (string Slug, string[] Keywords)[]
        {
            ("ban-phim", new[] { "ban phim", "keyboard", "keycap", "switch" }),
            ("chuot", new[] { "chuot", "mouse", "dpi" }),
            ("combo-ban-phim-chuot", new[] { "combo ban phim chuot", "combo keyboard mouse" }),
            ("lot-chuot", new[] { "lot chuot", "mouse pad", "mousepad" }),
            ("tai-nghe-gaming", new[] { "tai nghe", "headset", "gaming headset" }),
            ("cap-hdmi", new[] { "cap hdmi", "hdmi cable" }),
            ("cap-displayport", new[] { "displayport", "dp 1.", "dp 2." }),
            ("cap-type-c", new[] { "type c", "usb c", "usb-c" }),
            ("cap-mang-lan", new[] { "cat5", "cat6", "cat7", "cat8", "cap mang", "lan cable" }),
            ("bo-chuyen", new[] { "hub", "dock", "adapter", "bo chuyen", "converter", "displaylink" }),
            ("luu-tru-doc-the", new[] { "ssd", "hdd", "box o cung", "doc the", "card reader" }),
            ("am-thanh-micro", new[] { "loa", "speaker", "micro", "soundbar", "karaoke" }),
            ("camera-an-ninh", new[] { "camera", "webcam", "an ninh" })
        };

        return rules.FirstOrDefault(rule => rule.Keywords.Any(text.Contains)).Slug ?? "phu-kien-may-tinh";
    }

    private static string BuildProductCode(Product product)
    {
        var brand = NormalizeVietnamese(product.Brand?.Name ?? product.Brand?.Slug ?? "HP")
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .FirstOrDefault() ?? "HP";
        var source = FirstNonEmpty(product.ProductCode, product.Name, product.Slug);
        var tail = Regex.Replace(NormalizeVietnamese(source).ToUpperInvariant(), @"[^A-Z0-9]+", "-").Trim('-');
        if (tail.Length > 24) tail = tail[..24].Trim('-');
        return $"{brand.ToUpperInvariant()}-{tail}".Trim('-');
    }

    private static string NormalizeVietnamese(string value)
    {
        var normalized = (value ?? string.Empty).Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);
        foreach (var character in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
                builder.Append(character);
        }

        return builder
            .ToString()
            .Replace('đ', 'd')
            .Replace('Đ', 'D')
            .ToLowerInvariant();
    }

    private static string FirstNonEmpty(params string?[] values)
    {
        return values.FirstOrDefault(value => !string.IsNullOrWhiteSpace(value))?.Trim() ?? string.Empty;
    }

    private static string NormalizeProductStatus(string? status)
    {
        var normalized = (status ?? "active").Trim().ToLowerInvariant();
        return normalized is "active" or "inactive" or "draft" or "archived" ? normalized : "active";
    }

    private static string NormalizeImportMode(string? mode)
    {
        var normalized = (mode ?? "patch_non_empty").Trim().ToLowerInvariant().Replace("-", "_");
        return normalized switch
        {
            "create" or "create_only" => "create_only",
            "update" or "update_only" => "update_only",
            "patch" or "patch_non_empty" or "non_empty" => "patch_non_empty",
            _ => "upsert"
        };
    }

    private static string CreateExcelImportBatchId()
    {
        return $"imp_{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid():N}"[..32];
    }

    private static string ExtractExcelImportBatchId(string reason)
    {
        var match = Regex.Match(reason ?? string.Empty, @"Excel import batch\s+([A-Za-z0-9_\-]+)", RegexOptions.IgnoreCase);
        return match.Success ? match.Groups[1].Value : string.Empty;
    }

    private static class ProductExcelColumns
    {
        public const string ContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

        public static readonly string[] Headers =
        [
            "ProductCode",
            "Name",
            "Slug",
            "Category",
            "Brand",
            "Price",
            "OriginalPrice",
            "Stock",
            "Status",
            "Badge",
            "Image",
            "GalleryImages",
            "ShortDescription",
            "Description",
            "OverviewHtml",
            "OverviewJson",
            "Rating",
            "ReviewCount",
            "SoldCount",
            "SpecificationsJson",
            "OptionsJson",
            "VariantsJson"
        ];

        public static List<string> ResolveExportHeaders(List<string>? columns)
        {
            if (columns is null || columns.Count == 0)
                return Headers.ToList();

            var allowed = Headers.ToDictionary(NormalizeHeader, value => value, StringComparer.OrdinalIgnoreCase);
            var selected = columns
                .Select(NormalizeHeader)
                .Where(allowed.ContainsKey)
                .Select(column => allowed[column])
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            return selected.Count > 0 ? selected : Headers.ToList();
        }

        public static List<string> ResolveTemplateHeaders(string type)
        {
            var normalized = (type ?? "full").Trim().ToLowerInvariant();
            return normalized switch
            {
                "minimal" or "basic-price" => new List<string>
                {
                    "ProductCode",
                    "Name",
                    "Price"
                },
                "price-stock" => new List<string>
                {
                    "ProductCode",
                    "Price",
                    "OriginalPrice",
                    "Stock",
                    "Badge",
                    "Status",
                    "VariantsJson"
                },
                "price" or "update-price" => new List<string>
                {
                    "ProductCode",
                    "Price",
                    "OriginalPrice",
                    "Badge",
                    "VariantsJson"
                },
                "stock" or "update-stock" => new List<string>
                {
                    "ProductCode",
                    "Stock",
                    "Status",
                    "VariantsJson"
                },
                "description" or "content-description" => new List<string>
                {
                    "ProductCode",
                    "ShortDescription",
                    "Description",
                    "OverviewHtml",
                    "OverviewJson",
                    "SpecificationsJson"
                },
                "images" or "image" => new List<string>
                {
                    "ProductCode",
                    "Image",
                    "GalleryImages"
                },
                "variant" or "variants" => new List<string>
                {
                    "ProductCode",
                    "OptionsJson",
                    "VariantsJson"
                },
                "category-brand" or "category" => new List<string>
                {
                    "ProductCode",
                    "Category",
                    "Brand",
                    "Status"
                },
                "content" => new List<string>
                {
                    "ProductCode",
                    "Name",
                    "Slug",
                    "Image",
                    "GalleryImages",
                    "ShortDescription",
                    "Description",
                    "SpecificationsJson"
                },
                _ => Headers.ToList()
            };
        }

        public static Dictionary<string, int> BuildHeaderMap(List<string> headerRow)
        {
            var map = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            for (var index = 0; index < headerRow.Count; index++)
            {
                var key = ResolveHeaderKey(headerRow[index]);
                if (!string.IsNullOrWhiteSpace(key) && !map.ContainsKey(key))
                    map[key] = index;
            }

            foreach (var header in Headers)
            {
                if (!map.ContainsKey(NormalizeHeader(header)))
                    map[NormalizeHeader(header)] = -1;
            }

            return map;
        }

        public static Dictionary<string, int> RemoveBlankHeadersForRow(Dictionary<string, int> headerMap, List<string> row, IEnumerable<string>? keepHeaders = null)
        {
            var keep = (keepHeaders ?? Array.Empty<string>()).ToHashSet(StringComparer.OrdinalIgnoreCase);
            return headerMap
                .Where(pair =>
                    keep.Contains(pair.Key) ||
                    (pair.Value >= 0 && pair.Value < row.Count && !string.IsNullOrWhiteSpace(row[pair.Value])))
                .ToDictionary(pair => pair.Key, pair => pair.Value, StringComparer.OrdinalIgnoreCase);
        }

        private static string ResolveHeaderKey(string value)
        {
            var normalized = NormalizeHeader(value);
            var aliases = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
            {
                ["masanpham"] = "productcode",
                ["ma"] = "productcode",
                ["masp"] = "productcode",
                ["mahang"] = "productcode",
                ["model"] = "productcode",
                ["partnumber"] = "productcode",
                ["productid"] = "productcode",
                ["sku"] = "productcode",
                ["skumabanhang"] = "productcode",
                ["mabanhang"] = "productcode",
                ["mahangban"] = "productcode",
                ["tensanpham"] = "name",
                ["ten"] = "name",
                ["name"] = "name",
                ["tenhang"] = "name",
                ["duongdan"] = "slug",
                ["slug"] = "slug",
                ["danhmuc"] = "category",
                ["category"] = "category",
                ["categoryslug"] = "category",
                ["nhomsanpham"] = "category",
                ["thuonghieu"] = "brand",
                ["brand"] = "brand",
                ["brandslug"] = "brand",
                ["hang"] = "brand",
                ["giaban"] = "price",
                ["giabanvat"] = "price",
                ["giabanlevat"] = "price",
                ["price"] = "price",
                ["gia"] = "price",
                ["giahientai"] = "price",
                ["giakhuyenmai"] = "price",
                ["gianiemyet"] = "originalprice",
                ["giagoc"] = "originalprice",
                ["originalprice"] = "originalprice",
                ["giathitruong"] = "originalprice",
                ["tonkho"] = "stock",
                ["ton"] = "stock",
                ["kho"] = "stock",
                ["stock"] = "stock",
                ["sl"] = "stock",
                ["soluong"] = "stock",
                ["trangthai"] = "status",
                ["status"] = "status",
                ["vat"] = "badge",
                ["nhan"] = "badge",
                ["badge"] = "badge",
                ["anhchinh"] = "image",
                ["anh"] = "image",
                ["image"] = "image",
                ["hinhanh"] = "image",
                ["gallery"] = "galleryimages",
                ["galleryimages"] = "galleryimages",
                ["danhsachanh"] = "galleryimages",
                ["bosuutapanh"] = "galleryimages",
                ["motangan"] = "shortdescription",
                ["thongso"] = "shortdescription",
                ["thongsokythuat"] = "shortdescription",
                ["shortdescription"] = "shortdescription",
                ["mota"] = "description",
                ["motasanpham"] = "description",
                ["motachitiet"] = "description",
                ["motahtml"] = "description",
                ["description"] = "description",
                ["tongquanhtml"] = "overviewhtml",
                ["overviewhtml"] = "overviewhtml",
                ["tongquanjson"] = "overviewjson",
                ["overviewjson"] = "overviewjson",
                ["danhgia"] = "rating",
                ["rating"] = "rating",
                ["sodanhgia"] = "reviewcount",
                ["reviewcount"] = "reviewcount",
                ["daban"] = "soldcount",
                ["soldcount"] = "soldcount",
                ["thongsojson"] = "specificationsjson",
                ["specificationsjson"] = "specificationsjson",
                ["phanloaijson"] = "optionsjson",
                ["optionsjson"] = "optionsjson",
                ["bienthejson"] = "variantsjson",
                ["variantsjson"] = "variantsjson"
            };

            return aliases.TryGetValue(normalized, out var canonical) ? canonical : normalized;
        }

        public static async Task<ProductUpsertDto> ToDto(List<string> row, Dictionary<string, int> headerMap, ApplicationDbContext context)
        {
            var productCode = GetCell(row, headerMap, "ProductCode").Trim();
            var name = GetCell(row, headerMap, "Name").Trim();
            var image = GetCell(row, headerMap, "Image").Trim();
            var galleryImages = SplitList(GetCell(row, headerMap, "GalleryImages"));
            if (!string.IsNullOrWhiteSpace(image) && !galleryImages.Contains(image, StringComparer.OrdinalIgnoreCase))
                galleryImages.Insert(0, image);

            var categoryId = await ResolveCategoryId(context, GetCell(row, headerMap, "Category"));
            var brandId = await ResolveBrandId(context, GetCell(row, headerMap, "Brand"));
            var price = ParseDecimal(GetCell(row, headerMap, "Price"));
            var originalPrice = ParseNullableDecimal(GetCell(row, headerMap, "OriginalPrice"));
            var stock = ParseInt(GetCell(row, headerMap, "Stock"));
            var variants = ParseJsonList<ProductVariantUpsertDto>(GetCell(row, headerMap, "VariantsJson"));
            var options = ParseJsonList<ProductOptionUpsertDto>(GetCell(row, headerMap, "OptionsJson"));

            if (!variants.Any())
            {
                variants.Add(new ProductVariantUpsertDto
                {
                    Sku = string.IsNullOrWhiteSpace(productCode) ? $"{SlugHelper.Create(name).ToUpperInvariant()}-DEFAULT" : $"{productCode}-DEFAULT",
                    Price = price,
                    OriginalPrice = originalPrice,
                    Stock = stock,
                    Image = image,
                    IsDefault = true,
                    Status = NormalizeStatus(GetCell(row, headerMap, "Status")),
                    OptionValues = new List<string>()
                });
            }

            if (variants.All(v => !v.IsDefault) && variants.Count > 0)
                variants[0].IsDefault = true;

            return new ProductUpsertDto
            {
                ProductCode = productCode,
                Name = name,
                Slug = GetCell(row, headerMap, "Slug").Trim(),
                CategoryId = categoryId.ToString(),
                BrandId = brandId.ToString(),
                Badge = GetCell(row, headerMap, "Badge").Trim(),
                Status = NormalizeStatus(GetCell(row, headerMap, "Status")),
                Image = image,
                GalleryImages = galleryImages,
                ShortDescription = GetCell(row, headerMap, "ShortDescription"),
                Description = GetCell(row, headerMap, "Description"),
                OverviewHtml = GetCell(row, headerMap, "OverviewHtml"),
                OverviewJson = GetCell(row, headerMap, "OverviewJson"),
                Rating = ParseNullableDecimal(GetCell(row, headerMap, "Rating")),
                ReviewCount = ParseInt(GetCell(row, headerMap, "ReviewCount")),
                SoldCount = ParseInt(GetCell(row, headerMap, "SoldCount")),
                Specifications = ParseSpecifications(GetCell(row, headerMap, "SpecificationsJson"), GetCell(row, headerMap, "ShortDescription")),
                Options = options,
                Variants = variants
            };
        }

        public static string GetCell(List<string> row, Dictionary<string, int> headerMap, string header)
        {
            var key = NormalizeHeader(header);
            if (!headerMap.TryGetValue(key, out var index) || index < 0 || index >= row.Count)
                return string.Empty;
            return row[index] ?? string.Empty;
        }

        public static bool HasHeader(Dictionary<string, int> headerMap, string header)
        {
            return headerMap.TryGetValue(NormalizeHeader(header), out var index) && index >= 0;
        }

        private static async Task<Guid> ResolveCategoryId(ApplicationDbContext context, string value)
        {
            var normalized = value.Trim();
            if (Guid.TryParse(normalized, out var id))
                return id;

            var key = NormalizeLookup(normalized);
            var category = await context.Categories
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Slug.ToLower() == key || x.Name.ToLower() == key);

            return category?.Id ?? Guid.Empty;
        }

        private static async Task<Guid> ResolveBrandId(ApplicationDbContext context, string value)
        {
            var normalized = value.Trim();
            if (Guid.TryParse(normalized, out var id))
                return id;

            var key = NormalizeLookup(normalized);
            var brand = await context.Brands
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Slug.ToLower() == key || x.Name.ToLower() == key);

            return brand?.Id ?? Guid.Empty;
        }

        private static List<ProductSpecificationUpsertDto> ParseSpecifications(string jsonOrText, string fallbackText)
        {
            var parsed = ParseJsonList<ProductSpecificationUpsertDto>(jsonOrText);
            if (parsed.Any())
                return parsed;

            var source = string.IsNullOrWhiteSpace(jsonOrText) ? fallbackText : jsonOrText;
            return source
                .Split('|', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(part =>
                {
                    var separator = part.IndexOf(':');
                    if (separator < 0) separator = part.IndexOf('-');
                    if (separator < 0) return null;

                    return new ProductSpecificationUpsertDto
                    {
                        GroupName = "Thông số kỹ thuật",
                        Name = part[..separator].Trim(),
                        Value = part[(separator + 1)..].Trim()
                    };
                })
                .Where(item => item is not null && !string.IsNullOrWhiteSpace(item.Name) && !string.IsNullOrWhiteSpace(item.Value))
                .Cast<ProductSpecificationUpsertDto>()
                .ToList();
        }

        private static List<T> ParseJsonList<T>(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                return new List<T>();

            try
            {
                return JsonSerializer.Deserialize<List<T>>(value, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                }) ?? new List<T>();
            }
            catch
            {
                return new List<T>();
            }
        }

        private static List<string> SplitList(string value)
        {
            return (value ?? string.Empty)
                .Split(new[] { '|', ';', '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Where(item => !string.IsNullOrWhiteSpace(item))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
        }

        private static decimal ParseDecimal(string value)
        {
            return ParseNullableDecimal(value) ?? 0;
        }

        private static decimal? ParseNullableDecimal(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                return null;

            var normalized = value.Replace("đ", "", StringComparison.OrdinalIgnoreCase)
                .Replace("₫", "")
                .Replace(" ", "")
                .Trim();

            if (decimal.TryParse(normalized, NumberStyles.Number, CultureInfo.InvariantCulture, out var invariant))
                return invariant;

            if (decimal.TryParse(normalized, NumberStyles.Number, CultureInfo.GetCultureInfo("vi-VN"), out var vi))
                return vi;

            normalized = Regex.Replace(normalized, @"[^\d,\.]", "");
            normalized = normalized.Replace(".", "").Replace(",", ".");
            return decimal.TryParse(normalized, NumberStyles.Number, CultureInfo.InvariantCulture, out var fallback) ? fallback : null;
        }

        private static int ParseInt(string value)
        {
            var number = ParseNullableDecimal(value);
            return number.HasValue ? Math.Max(0, (int)Math.Round(number.Value, 0)) : 0;
        }

        private static string NormalizeStatus(string status)
        {
            var normalized = string.IsNullOrWhiteSpace(status) ? "active" : status.Trim().ToLowerInvariant();
            return normalized is "active" or "inactive" or "draft" or "archived" ? normalized : normalized;
        }

        private static string NormalizeHeader(string value)
        {
            var normalized = AdminProductsController.NormalizeVietnamese(value ?? string.Empty);
            return Regex.Replace(normalized, @"[^a-z0-9]+", "").Trim().ToLowerInvariant();
        }

        private static string NormalizeLookup(string value)
        {
            return (value ?? string.Empty).Trim().ToLowerInvariant();
        }
    }

    private static class SimpleXlsx
    {
        private static readonly XNamespace MainNs = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
        private static readonly XNamespace RelNs = "http://schemas.openxmlformats.org/package/2006/relationships";
        private static readonly XNamespace OfficeRelNs = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

        public static byte[] Create(string sheetName, List<List<string>> rows)
        {
            using var output = new MemoryStream();
            using (var archive = new ZipArchive(output, ZipArchiveMode.Create, true))
            {
                WriteEntry(archive, "[Content_Types].xml", ContentTypesXml());
                WriteEntry(archive, "_rels/.rels", RootRelsXml());
                WriteEntry(archive, "docProps/app.xml", AppXml());
                WriteEntry(archive, "docProps/core.xml", CoreXml());
                WriteEntry(archive, "xl/workbook.xml", WorkbookXml(sheetName));
                WriteEntry(archive, "xl/_rels/workbook.xml.rels", WorkbookRelsXml());
                WriteEntry(archive, "xl/sharedStrings.xml", SharedStringsXml(rows));
                WriteEntry(archive, "xl/worksheets/sheet1.xml", WorksheetXml(rows));
            }

            return output.ToArray();
        }

        public static List<List<string>> Read(Stream stream)
        {
            using var archive = new ZipArchive(stream, ZipArchiveMode.Read, false);
            var sharedStrings = ReadSharedStrings(archive);
            var sheetEntry = archive.GetEntry("xl/worksheets/sheet1.xml")
                ?? archive.Entries.FirstOrDefault(entry => entry.FullName.StartsWith("xl/worksheets/sheet", StringComparison.OrdinalIgnoreCase));

            if (sheetEntry is null)
                return new List<List<string>>();

            using var sheetStream = sheetEntry.Open();
            var doc = XDocument.Load(sheetStream);
            var rows = new List<List<string>>();

            foreach (var row in doc.Descendants(MainNs + "row"))
            {
                var values = new List<string>();
                foreach (var cell in row.Elements(MainNs + "c"))
                {
                    var reference = cell.Attribute("r")?.Value ?? string.Empty;
                    var columnIndex = ColumnIndex(reference);
                    while (values.Count < columnIndex)
                        values.Add(string.Empty);

                    values.Add(ReadCellValue(cell, sharedStrings));
                }

                rows.Add(values);
            }

            return rows;
        }

        private static List<string> ReadSharedStrings(ZipArchive archive)
        {
            var entry = archive.GetEntry("xl/sharedStrings.xml");
            if (entry is null)
                return new List<string>();

            using var stream = entry.Open();
            var doc = XDocument.Load(stream);
            return doc.Descendants(MainNs + "si")
                .Select(si => string.Concat(si.Descendants(MainNs + "t").Select(t => t.Value)))
                .ToList();
        }

        private static string ReadCellValue(XElement cell, List<string> sharedStrings)
        {
            var type = cell.Attribute("t")?.Value;
            var value = cell.Element(MainNs + "v")?.Value ?? string.Empty;

            if (type == "s" && int.TryParse(value, out var sharedIndex) && sharedIndex >= 0 && sharedIndex < sharedStrings.Count)
                return sharedStrings[sharedIndex];

            if (type == "inlineStr")
                return string.Concat(cell.Descendants(MainNs + "t").Select(t => t.Value));

            return value;
        }

        private static int ColumnIndex(string cellReference)
        {
            var letters = new string(cellReference.TakeWhile(char.IsLetter).ToArray());
            if (string.IsNullOrWhiteSpace(letters))
                return 0;

            var index = 0;
            foreach (var letter in letters.ToUpperInvariant())
                index = index * 26 + (letter - 'A' + 1);

            return Math.Max(0, index - 1);
        }

        private static string WorksheetXml(List<List<string>> rows)
        {
            var strings = BuildSharedStringMap(rows);
            var headers = rows.FirstOrDefault() ?? new List<string>();
            var sheetRows = rows.Select((row, rowIndex) =>
            {
                var cells = row.Select((value, columnIndex) =>
                {
                    var cellRef = $"{ColumnName(columnIndex)}{rowIndex + 1}";
                    var text = value ?? string.Empty;

                    if (rowIndex > 0 &&
                        IsNumericColumn(headers.ElementAtOrDefault(columnIndex)) &&
                        decimal.TryParse(text, NumberStyles.Number, CultureInfo.InvariantCulture, out _))
                    {
                        return new XElement(MainNs + "c",
                            new XAttribute("r", cellRef),
                            new XElement(MainNs + "v", text));
                    }

                    var stringIndex = strings[text];
                    return new XElement(MainNs + "c",
                        new XAttribute("r", cellRef),
                        new XAttribute("t", "s"),
                        new XElement(MainNs + "v", stringIndex));
                });

                return new XElement(MainNs + "row", new XAttribute("r", rowIndex + 1), cells);
            });

            return new XDocument(
                new XDeclaration("1.0", "utf-8", "yes"),
                    new XElement(MainNs + "worksheet",
                    new XElement(MainNs + "sheetData", sheetRows))).ToString(SaveOptions.DisableFormatting);
        }

        private static bool IsNumericColumn(string? header)
        {
            return header is "Price" or "OriginalPrice" or "Stock" or "Rating" or "ReviewCount" or "SoldCount";
        }

        private static string SharedStringsXml(List<List<string>> rows)
        {
            var strings = BuildSharedStringMap(rows);
            var items = strings
                .OrderBy(item => item.Value)
                .Select(item => new XElement(MainNs + "si", new XElement(MainNs + "t", item.Key)));

            return new XDocument(
                new XDeclaration("1.0", "utf-8", "yes"),
                new XElement(MainNs + "sst",
                    new XAttribute("count", rows.Sum(row => row.Count)),
                    new XAttribute("uniqueCount", strings.Count),
                    items)).ToString(SaveOptions.DisableFormatting);
        }

        private static Dictionary<string, int> BuildSharedStringMap(List<List<string>> rows)
        {
            var map = new Dictionary<string, int>(StringComparer.Ordinal);
            foreach (var value in rows.SelectMany(row => row).Select(value => value ?? string.Empty))
            {
                if (!map.ContainsKey(value))
                    map[value] = map.Count;
            }

            return map;
        }

        private static string ColumnName(int index)
        {
            var dividend = index + 1;
            var columnName = string.Empty;

            while (dividend > 0)
            {
                var modulo = (dividend - 1) % 26;
                columnName = Convert.ToChar('A' + modulo) + columnName;
                dividend = (dividend - modulo) / 26;
            }

            return columnName;
        }

        private static void WriteEntry(ZipArchive archive, string path, string content)
        {
            var entry = archive.CreateEntry(path, CompressionLevel.Fastest);
            using var writer = new StreamWriter(entry.Open(), new UTF8Encoding(false));
            writer.Write(content);
        }

        private static string ContentTypesXml() =>
            """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>""";

        private static string RootRelsXml() =>
            """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>""";

        private static string WorkbookRelsXml() =>
            """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>""";

        private static string WorkbookXml(string sheetName) =>
            new XDocument(
                new XDeclaration("1.0", "utf-8", "yes"),
                new XElement(MainNs + "workbook",
                    new XAttribute(XNamespace.Xmlns + "r", OfficeRelNs),
                    new XElement(MainNs + "sheets",
                        new XElement(MainNs + "sheet",
                            new XAttribute("name", sheetName),
                            new XAttribute("sheetId", "1"),
                            new XAttribute(OfficeRelNs + "id", "rId1"))))).ToString(SaveOptions.DisableFormatting);

        private static string AppXml() =>
            """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Huy Phat Electronics</Application></Properties>""";

        private static string CoreXml() =>
            $"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>Huy Phat Electronics</dc:creator><cp:lastModifiedBy>Huy Phat Electronics</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">{DateTime.UtcNow:O}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">{DateTime.UtcNow:O}</dcterms:modified></cp:coreProperties>""";
    }

    private static class ProductImportParser
    {
        private static readonly RegexOptions Options = RegexOptions.IgnoreCase | RegexOptions.Singleline | RegexOptions.CultureInvariant;

        public static ProductImportPreviewDto Parse(string html, Uri sourceUri)
        {
            var body = RemoveNoise(html);
            var productCode = ExtractProductCode(body);
            var specs = ExtractSpecifications(body, productCode);
            var description = ExtractDescription(body);

            return new ProductImportPreviewDto
            {
                Name = CleanProductName(
                    FirstNonEmpty(
                        FirstClassText(body, "name"),
                        Meta(html, "property", "og:title"),
                        Meta(html, "name", "twitter:title"),
                        JsonLdValue(html, "name"),
                        FirstTagText(body, "h1"),
                        FirstTagText(body, "title")),
                    sourceUri.Host),
                ShortDescription = BuildSpecificationsHtml(specs),
                Description = description,
                Specifications = specs
            };
        }

        private static string RemoveNoise(string html)
        {
            var value = Regex.Replace(html, @"<script\b[^>]*>[\s\S]*?</script>", " ", Options);
            value = Regex.Replace(value, @"<style\b[^>]*>[\s\S]*?</style>", " ", Options);
            value = Regex.Replace(value, @"<!--[\s\S]*?-->", " ", Options);
            value = Regex.Replace(value, @"<(nav|header|footer|aside)\b[^>]*>[\s\S]*?</\1>", " ", Options);
            return value;
        }

        private static List<ProductSpecificationUpsertDto> ExtractSpecifications(string html, string productCode)
        {
            var specs = new List<ProductSpecificationUpsertDto>();
            var source = FirstContentBlock(html, "thong so") ?? html;

            if (!string.IsNullOrWhiteSpace(productCode))
                AddSpec(specs, "Mã sản phẩm", productCode);

            AddTableSpecifications(specs, source);

            if (specs.Count <= (string.IsNullOrWhiteSpace(productCode) ? 0 : 1))
                AddTableSpecifications(specs, html);

            foreach (Match item in Regex.Matches(source, @"<li\b[^>]*>(.*?)</li>", Options))
            {
                var text = Text(item.Groups[1].Value);
                var separator = text.IndexOf(':');
                if (separator <= 0 || separator > 60 || separator >= text.Length - 1)
                    continue;

                AddSpec(specs, text[..separator], text[(separator + 1)..]);
            }

            var normalized = specs
                .Where(spec => spec.Name.Length > 0 && spec.Value.Length > 0)
                .GroupBy(spec => spec.Name, StringComparer.OrdinalIgnoreCase)
                .Select(group => group.First())
                .Take(36)
                .ToList();

            return normalized;
        }

        private static void AddTableSpecifications(List<ProductSpecificationUpsertDto> specs, string html)
        {
            foreach (Match table in Regex.Matches(html, @"<table\b[^>]*>(?<table>.*?)</table>", Options))
            {
                var tableText = NormalizeKey(Text(table.Value));
                var rows = Regex.Matches(table.Groups["table"].Value, @"<tr\b[^>]*>(.*?)</tr>", Options);
                var usefulRows = 0;

                foreach (Match row in rows)
                {
                    var cells = Regex.Matches(row.Groups[1].Value, @"<t[hd]\b[^>]*>(.*?)</t[hd]>", Options)
                        .Select(match => Text(match.Groups[1].Value))
                        .Where(value => value.Length > 0)
                        .ToList();

                    if (cells.Count < 2)
                        continue;

                    var beforeCount = specs.Count;
                    AddSpec(specs, cells[0], string.Join(" ", cells.Skip(1)));
                    if (specs.Count > beforeCount)
                        usefulRows++;
                }

                if (usefulRows > 0 && (tableText.Contains("thong so", StringComparison.OrdinalIgnoreCase) || tableText.Contains("hang", StringComparison.OrdinalIgnoreCase)))
                    break;
            }
        }

        private static string ExtractDescription(string html)
        {
            var descriptionBlock = FirstContentBlock(html, "mo ta san pham");
            if (!string.IsNullOrWhiteSpace(descriptionBlock))
            {
                var formatted = BuildDescriptionHtml(descriptionBlock);
                if (!string.IsNullOrWhiteSpace(formatted))
                    return formatted;
            }

            var metaDescription = FirstNonEmpty(
                Meta(html, "name", "description"),
                Meta(html, "property", "og:description"),
                JsonLdValue(html, "description"));

            var paragraphs = SplitLines(metaDescription)
                .Concat(Regex.Matches(html, @"<p\b[^>]*>(.*?)</p>", Options)
                    .Select(match => Text(match.Groups[1].Value))
                    .Where(IsUsefulDescriptionParagraph))
                .Select(NormalizeImportedText)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(8)
                .ToList();

            return paragraphs.Any()
                ? BuildDescriptionSection("MÔ TẢ SẢN PHẨM", paragraphs)
                : string.Empty;
        }

        private static bool IsUsefulDescriptionParagraph(string value)
        {
            if (value.Length < 45 || value.Length > 900)
                return false;

            var lower = value.ToLowerInvariant();
            var blocked = new[] { "cookie", "copyright", "đăng nhập", "giỏ hàng", "thanh toán", "bảo mật", "hotline", "facebook", "zalo" };
            return !blocked.Any(lower.Contains);
        }

        private static string BuildSpecificationsHtml(List<ProductSpecificationUpsertDto> specs)
        {
            var rows = specs
                .Where(spec => !string.IsNullOrWhiteSpace(spec.Name) && !string.IsNullOrWhiteSpace(spec.Value))
                .Take(18)
                .Select(spec =>
                    $"        <tr>\n            <td><strong>{WebUtility.HtmlEncode(spec.Name)}</strong></td>\n            <td>{WebUtility.HtmlEncode(spec.Value)}</td>\n        </tr>")
                .ToList();

            return rows.Any()
                ? $"<p><strong>THÔNG SỐ KỸ THUẬT</strong></p>\n<table><tbody>\n{string.Join("\n", rows)}\n</tbody></table>"
                : string.Empty;
        }

        private static void AddSpec(List<ProductSpecificationUpsertDto> specs, string name, string value)
        {
            var cleanName = NormalizeImportedText(CleanSpecPart(name));
            var cleanValue = NormalizeImportedText(CleanSpecPart(value));

            if (cleanName.Length < 2 || cleanValue.Length < 1 || cleanName.Length > 80 || cleanValue.Length > 260)
                return;

            var badNames = new[] { "giá", "price", "mua hàng", "số lượng", "quantity", "thêm vào giỏ" };
            if (badNames.Any(item => cleanName.Contains(item, StringComparison.OrdinalIgnoreCase)))
                return;

            specs.Add(new ProductSpecificationUpsertDto
            {
                GroupName = "Thông số kỹ thuật",
                Name = cleanName,
                Value = cleanValue
            });
        }

        private static string CleanSpecPart(string value)
        {
            return Regex.Replace(Text(value), @"\s+", " ").Trim(' ', '-', ':', '|');
        }

        private static string BuildDescriptionHtml(string html)
        {
            var sections = new List<string>();

            foreach (var heading in new[] { "MÔ TẢ SẢN PHẨM", "TÍNH NĂNG SẢN PHẨM", "GHI CHÚ" })
            {
                var items = ExtractItemsForHeading(html, heading);
                if (items.Any())
                    sections.Add(BuildDescriptionSection(heading, items));
            }

            return string.Join("\n", sections);
        }

        private static string BuildDescriptionSection(string heading, IEnumerable<string> items)
        {
            var listItems = items
                .Select(NormalizeImportedText)
                .Where(item => !string.IsNullOrWhiteSpace(item))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Select(item => $"    <li>{WebUtility.HtmlEncode(item)}</li>")
                .ToList();

            if (!listItems.Any())
                return string.Empty;

            return $"<p><strong>{heading}</strong></p>\n<ul>\n{string.Join("\n", listItems)}\n</ul>";
        }

        private static List<string> ExtractItemsForHeading(string html, string heading)
        {
            var headingMatches = Regex.Matches(html, @"<p\b[^>]*>\s*<strong\b[^>]*>(?<heading>.*?)</strong>\s*</p>", Options)
                .Cast<Match>()
                .Where(match => NormalizeKey(Text(match.Groups["heading"].Value)) == NormalizeKey(heading))
                .ToList();

            if (!headingMatches.Any())
                return new List<string>();

            var start = headingMatches[0].Index + headingMatches[0].Length;
            var nextHeading = Regex.Match(html[start..], @"<p\b[^>]*>\s*<strong\b[^>]*>.*?</strong>\s*</p>", Options);
            var sectionHtml = nextHeading.Success ? html.Substring(start, nextHeading.Index) : html[start..];

            var listItems = Regex.Matches(sectionHtml, @"<li\b[^>]*>(.*?)</li>", Options)
                .Select(match => Text(match.Groups[1].Value))
                .Where(IsUsefulImportedLine)
                .ToList();

            if (listItems.Any())
                return listItems;

            return Regex.Matches(sectionHtml, @"<p\b[^>]*>(.*?)</p>", Options)
                .Select(match => Text(match.Groups[1].Value))
                .Where(IsUsefulImportedLine)
                .ToList();
        }

        private static string? FirstContentBlock(string html, string normalizedKeyword)
        {
            foreach (Match match in Regex.Matches(html, @"<div\b(?=[^>]*class\s*=\s*[""'][^""']*\btext-secondary\b)[^>]*>(?<content>.*?)</div>", Options))
            {
                var content = match.Groups["content"].Value;
                if (NormalizeKey(Text(content)).Contains(normalizedKeyword, StringComparison.OrdinalIgnoreCase))
                    return content;
            }

            return null;
        }

        private static string ExtractProductCode(string html)
        {
            var code = FirstNonEmpty(
                FirstClassText(html, "product-default-code"),
                Regex.Match(Text(html), @"\b[A-Z]{1,4}[- ]?\d{3,5}[A-Z0-9-]*\b", RegexOptions.CultureInvariant).Value);

            return NormalizeImportedText(code);
        }

        private static string FirstClassText(string html, string className)
        {
            var match = Regex.Match(html, $@"<[^>]+\bclass\s*=\s*[""'][^""']*\b{Regex.Escape(className)}\b[^""']*[""'][^>]*>(?<content>.*?)</[^>]+>", Options);
            return match.Success ? Text(match.Groups["content"].Value) : string.Empty;
        }

        private static IEnumerable<string> SplitLines(string value)
        {
            return (value ?? string.Empty)
                .Split(new[] { "\r\n", "\n", "\r", "\t" }, StringSplitOptions.RemoveEmptyEntries)
                .Select(line => Regex.Replace(line, @"\s+", " ").Trim())
                .Where(IsUsefulDescriptionParagraph);
        }

        private static bool IsUsefulImportedLine(string value)
        {
            if (string.IsNullOrWhiteSpace(value) || value.Trim().Length < 3 || value.Length > 900)
                return false;

            var lower = value.ToLowerInvariant();
            var blocked = new[] { "cookie", "copyright", "đăng nhập", "giỏ hàng", "thanh toán", "bảo mật", "hotline", "facebook", "zalo" };
            return !blocked.Any(lower.Contains);
        }

        private static string NormalizeImportedText(string value)
        {
            var text = Regex.Replace(value ?? string.Empty, @"\s+", " ").Trim();
            text = Regex.Replace(text, @"\bmale\b", "M", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            text = Regex.Replace(text, @"\bfemale\b", "F", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            text = Regex.Replace(text, @"\bđực\b", "M", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            text = Regex.Replace(text, @"\bcái\b", "F", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            return text;
        }

        private static string NormalizeKey(string value)
        {
            var normalized = (value ?? string.Empty).Normalize(NormalizationForm.FormD);
            var builder = new StringBuilder(normalized.Length);

            foreach (var character in normalized)
            {
                if (CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
                    builder.Append(character);
            }

            return builder
                .ToString()
                .Normalize(NormalizationForm.FormC)
                .Replace('đ', 'd')
                .Replace('Đ', 'D')
                .ToLowerInvariant();
        }

        private static string CleanProductName(string value, string host)
        {
            var text = Text(value);
            if (string.IsNullOrWhiteSpace(text))
                return string.Empty;

            text = Regex.Replace(text, @"\s+[-|–]\s+.*$", "", RegexOptions.CultureInvariant).Trim();
            text = Regex.Replace(text, @"\s+", " ");

            var hostName = host.Replace("www.", "", StringComparison.OrdinalIgnoreCase);
            text = text.Replace(hostName, "", StringComparison.OrdinalIgnoreCase).Trim(' ', '-', '|');
            return text.Length > 180 ? text[..180].Trim() : text;
        }

        private static string Meta(string html, string attrName, string attrValue)
        {
            var pattern = $@"<meta\b(?=[^>]*\b{Regex.Escape(attrName)}\s*=\s*[""']{Regex.Escape(attrValue)}[""'])(?=[^>]*\bcontent\s*=\s*[""'](?<content>[^""']+)[""'])[^>]*>";
            return WebUtility.HtmlDecode(Regex.Match(html, pattern, Options).Groups["content"].Value).Trim();
        }

        private static string JsonLdValue(string html, string property)
        {
            foreach (Match script in Regex.Matches(html, @"<script\b[^>]*type\s*=\s*[""']application/ld\+json[""'][^>]*>(.*?)</script>", Options))
            {
                var decoded = WebUtility.HtmlDecode(script.Groups[1].Value);
                var match = Regex.Match(decoded, $@"""{Regex.Escape(property)}""\s*:\s*""(?<value>[^""]+)""", Options);
                if (match.Success)
                    return match.Groups["value"].Value.Trim();
            }

            return string.Empty;
        }

        private static string FirstTagText(string html, string tagName)
        {
            var match = Regex.Match(html, $@"<{Regex.Escape(tagName)}\b[^>]*>(.*?)</{Regex.Escape(tagName)}>", Options);
            return match.Success ? Text(match.Groups[1].Value) : string.Empty;
        }

        private static string Text(string html)
        {
            var value = Regex.Replace(html, @"<br\s*/?>", "\n", Options);
            value = Regex.Replace(value, @"<[^>]+>", " ", Options);
            value = WebUtility.HtmlDecode(value);
            return Regex.Replace(value, @"\s+", " ").Trim();
        }

        private static string FirstNonEmpty(params string[] values)
        {
            return values.FirstOrDefault(value => !string.IsNullOrWhiteSpace(value)) ?? string.Empty;
        }
    }

    private sealed record NormalizedProduct
    {
        public NormalizedProduct(string error)
        {
            Error = error;
            Name = string.Empty;
            ProductCode = string.Empty;
            Options = new List<ProductOptionUpsertDto>();
            Variants = new List<ProductVariantUpsertDto>();
            Specifications = new List<ProductSpecificationUpsertDto>();
            GalleryImages = new List<string>();
        }

        public NormalizedProduct(
            string name,
            string productCode,
            List<ProductOptionUpsertDto> options,
            List<ProductVariantUpsertDto> variants,
            List<ProductSpecificationUpsertDto> specifications,
            List<string> galleryImages)
        {
            Name = name;
            ProductCode = productCode;
            Options = options;
            Variants = variants;
            Specifications = specifications;
            GalleryImages = galleryImages;
        }

        public string? Error { get; }
        public string Name { get; }
        public string ProductCode { get; }
        public List<ProductOptionUpsertDto> Options { get; }
        public List<ProductVariantUpsertDto> Variants { get; }
        public List<ProductSpecificationUpsertDto> Specifications { get; }
        public List<string> GalleryImages { get; }
    }
}
