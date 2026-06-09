namespace KingCommerce.API.Entities;

public class CrmCustomerProfile : BaseEntity
{
    public string CustomerKey { get; set; } = string.Empty;

    public string Stage { get; set; } = "lead";

    public string Priority { get; set; } = "normal";

    public string Owner { get; set; } = string.Empty;

    public DateTime? NextActionAt { get; set; }

    public string Note { get; set; } = string.Empty;

    public string TagsJson { get; set; } = "[]";

    public DateTime? LastTouchAt { get; set; }

    public string Source { get; set; } = "manual";

    public decimal? ExpectedValue { get; set; }

    public ICollection<CrmActivity> Activities { get; set; } = new List<CrmActivity>();
}
