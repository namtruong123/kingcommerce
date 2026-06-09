namespace KingCommerce.API.DTOs.News;

public class NewsArticleDto
{
    public Guid Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Excerpt { get; set; } = string.Empty;

    public string ContentHtml { get; set; } = string.Empty;

    public string Category { get; set; } = string.Empty;

    public string Author { get; set; } = string.Empty;

    public string ThumbnailUrl { get; set; } = string.Empty;

    public string[] Tags { get; set; } = Array.Empty<string>();

    public bool IsPublished { get; set; }

    public bool IsFeatured { get; set; }

    public bool IsHotTopic { get; set; }

    public int ViewCount { get; set; }

    public int SortOrder { get; set; }

    public DateTime? PublishedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }
}
