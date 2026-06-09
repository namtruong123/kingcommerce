using KingCommerce.API.DTOs.Product;
using KingCommerce.API.Helpers;
using KingCommerce.API.Interfaces;
using Asp.Versioning;
using Microsoft.AspNetCore.Mvc;

namespace KingCommerce.API.Controllers;

[ApiController]
[Route("api/v{version:apiVersion}/[controller]")]
[ApiVersion("1.0")]
public class ProductController : ControllerBase
{
    private readonly IProductService _service;

    public ProductController(IProductService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetProducts()
    {
        var result = await _service.GetAllAsync();
        return Ok(ApiResponse<List<ProductResponseDto>>.Ok(result, "Products retrieved successfully"));
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchProducts([FromQuery] ProductQueryParams query)
    {
        var result = await _service.SearchAsync(query);
        return Ok(ApiResponse<PagedResult<ProductResponseDto>>.Ok(result, "Products searched successfully"));
    }

    [HttpPost]
    public async Task<IActionResult> CreateProduct(CreateProductDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return Created("/api/v1/Product", ApiResponse<ProductResponseDto>.Ok(result, "Product created successfully"));
    }
}
