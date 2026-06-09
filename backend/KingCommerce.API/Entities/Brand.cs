namespace KingCommerce.API.Entities;

public class Brand : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Logo { get; set; } = string.Empty;
}
