namespace KingCommerce.API.Helpers;

public class ProductQueryParams
{
    public string? Search { get; set; }

    public Guid? CategoryId { get; set; }

    public string? Category { get; set; }

    public Guid? BrandId { get; set; }

    public string? Brand { get; set; }

    public decimal? MinRating { get; set; }

    public decimal? MinPrice { get; set; }

    public decimal? MaxPrice { get; set; }

    public string SortBy { get; set; } = "name_asc"; // name_asc, name_desc, price_asc, price_desc, newest

    public int Page { get; set; } = 1;

    public int PageSize { get; set; } = 12;

    public void Validate()
    {
        if (Page < 1)
            Page = 1;

        if (PageSize < 1)
            PageSize = 12;

        if (PageSize > 48)
            PageSize = 48; // Max public page size to protect first load and category pages.

        if (MinPrice < 0)
            MinPrice = null;

        if (MaxPrice < 0)
            MaxPrice = null;

        if (MinPrice.HasValue && MaxPrice.HasValue && MinPrice > MaxPrice)
        {
            var temp = MinPrice;
            MinPrice = MaxPrice;
            MaxPrice = temp;
        }
    }
}
