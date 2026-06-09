namespace KingCommerce.API.Entities;

public class EmailTemplate : BaseEntity
{
    public string Key { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Category { get; set; } = "newsletter";

    public string Subject { get; set; } = string.Empty;

    public string PreviewText { get; set; } = string.Empty;

    public string HtmlBody { get; set; } = string.Empty;

    public string PlainTextBody { get; set; } = string.Empty;

    public bool IsDefault { get; set; }

    public bool IsActive { get; set; } = true;
}
