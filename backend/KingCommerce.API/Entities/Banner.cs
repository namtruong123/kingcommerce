using System.ComponentModel.DataAnnotations;

namespace KingCommerce.API.Entities;

public class Banner : BaseEntity
{
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(600)]
    public string Subtitle { get; set; } = string.Empty;

    [MaxLength(120)]
    public string Position { get; set; } = "homepage";

    public string ImageUrl { get; set; } = string.Empty;

    public string LinkUrl { get; set; } = string.Empty;

    [MaxLength(80)]
    public string ButtonText { get; set; } = string.Empty;

    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;

    public bool OpenInNewTab { get; set; }
}
