namespace KingCommerce.API.DTOs.Catalog;

public class CategoryDto
{
    public Guid Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public Guid? ParentId { get; set; }

    public List<CategoryDto> Children { get; set; } = new();
}
