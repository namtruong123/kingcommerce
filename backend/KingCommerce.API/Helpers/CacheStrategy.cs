using Microsoft.AspNetCore.Mvc;

namespace KingCommerce.API.Helpers;

/// <summary>
/// Cache control extension for API responses
/// Used for categorizing endpoints for different caching strategies
/// </summary>
[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
public class CacheableAttribute : Attribute
{
    public int DurationSeconds { get; set; }
    public string CacheKey { get; set; } = string.Empty;

    public CacheableAttribute(int durationSeconds = 300, string cacheKey = "")
    {
        DurationSeconds = durationSeconds;
        CacheKey = cacheKey;
    }
}

/// <summary>
/// Response caching strategy
/// </summary>
public class CacheStrategy
{
    /// <summary>
    /// Homepage categories - Cached 1 hour (stable data)
    /// </summary>
    public const int Categories = 3600;

    /// <summary>
    /// Hot products - Cached 30 minutes (semi-dynamic)
    /// </summary>
    public const int HotProducts = 1800;

    /// <summary>
    /// Brands - Cached 1 hour (stable data)
    /// </summary>
    public const int Brands = 3600;

    /// <summary>
    /// Product details - Cached 15 minutes (dynamic)
    /// </summary>
    public const int ProductDetails = 900;

    /// <summary>
    /// Search results - Cached 5 minutes (highly dynamic)
    /// </summary>
    public const int SearchResults = 300;

    /// <summary>
    /// User-specific data - No cache
    /// </summary>
    public const int NoCache = 0;
}
