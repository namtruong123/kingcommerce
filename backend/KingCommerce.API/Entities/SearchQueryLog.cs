namespace KingCommerce.API.Entities;

public class SearchQueryLog : BaseEntity
{
    public string Query { get; set; } = string.Empty;

    public string NormalizedQuery { get; set; } = string.Empty;

    public string Scope { get; set; } = "public";

    public int ResultCount { get; set; }

    public string SuggestedKeywords { get; set; } = string.Empty;

    public string SuggestedProductIds { get; set; } = string.Empty;

    public string IpAddress { get; set; } = string.Empty;

    public string UserAgent { get; set; } = string.Empty;
}
