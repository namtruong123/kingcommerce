using System.ComponentModel.DataAnnotations;

namespace KingCommerce.API.DTOs.News;

public class NewsArticleUpsertDto
{
    [Required]
    [MaxLength(220)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(240)]
    public string? Slug { get; set; }

    [Required]
    [MaxLength(600)]
    public string Excerpt { get; set; } = string.Empty;

    public string ContentHtml { get; set; } = string.Empty;

    [Required]
    [MaxLength(120)]
    public string Category { get; set; } = string.Empty;

    [MaxLength(120)]
    public string Author { get; set; } = "Huy Phat Tech";

    [Required]
    [MaxLength(500)]
    public string ThumbnailUrl { get; set; } = string.Empty;

    public string[] Tags { get; set; } = Array.Empty<string>();

    public bool IsPublished { get; set; } = true;

    public bool IsFeatured { get; set; }

    public bool IsHotTopic { get; set; }

    public int SortOrder { get; set; }

    public DateTime? PublishedAt { get; set; }
}
