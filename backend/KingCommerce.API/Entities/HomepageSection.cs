using System.ComponentModel.DataAnnotations;

namespace KingCommerce.API.Entities;

public class HomepageSection : BaseEntity
{
    [MaxLength(120)]
    public string Key { get; set; } = string.Empty;

    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    public string PayloadJson { get; set; } = "{}";

    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;
}
