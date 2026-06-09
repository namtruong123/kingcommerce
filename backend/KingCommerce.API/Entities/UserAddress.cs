namespace KingCommerce.API.Entities;

public class UserAddress : BaseEntity
{
    public Guid UserId { get; set; }

    public User User { get; set; } = null!;

    public string FullName { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public string Province { get; set; } = string.Empty;

    public string District { get; set; } = string.Empty;

    public string Ward { get; set; } = string.Empty;

    public string AddressLine { get; set; } = string.Empty;

    public bool IsDefault { get; set; }
}
