namespace KingCommerce.API.Entities;

public class CrmActivity : BaseEntity
{
    public Guid CrmCustomerProfileId { get; set; }

    public CrmCustomerProfile CrmCustomerProfile { get; set; } = null!;

    public string Type { get; set; } = "note";

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public DateTime? DueAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public Guid? CreatedByUserId { get; set; }

    public User? CreatedByUser { get; set; }
}
