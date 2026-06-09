namespace KingCommerce.API.Helpers;

public class OrderQueryParams
{
    public string? OrderCode { get; set; }

    public string? Status { get; set; } // Pending, Confirmed, Paid, Processing, Shipping, Completed, Cancelled, Refunded

    public string? PaymentStatus { get; set; } // Pending, Paid, Failed

    public DateTime? FromDate { get; set; }

    public DateTime? ToDate { get; set; }

    public decimal? MinAmount { get; set; }

    public decimal? MaxAmount { get; set; }

    public string SortBy { get; set; } = "newest"; // newest, oldest, amount_asc, amount_desc

    public int Page { get; set; } = 1;

    public int PageSize { get; set; } = 20;

    public void Validate()
    {
        if (Page < 1)
            Page = 1;

        if (PageSize < 1)
            PageSize = 20;

        if (PageSize > 100)
            PageSize = 100;

        if (FromDate.HasValue && ToDate.HasValue && FromDate > ToDate)
        {
            var temp = FromDate;
            FromDate = ToDate;
            ToDate = temp;
        }

        if (MinAmount < 0)
            MinAmount = null;

        if (MaxAmount < 0)
            MaxAmount = null;

        if (MinAmount.HasValue && MaxAmount.HasValue && MinAmount > MaxAmount)
        {
            var temp = MinAmount;
            MinAmount = MaxAmount;
            MaxAmount = temp;
        }
    }
}
