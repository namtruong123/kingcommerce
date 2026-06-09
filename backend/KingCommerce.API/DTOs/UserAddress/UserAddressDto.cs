namespace KingCommerce.API.DTOs.UserAddress;

public class UserAddressDto
{
    public Guid Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public string Province { get; set; } = string.Empty;

    public string District { get; set; } = string.Empty;

    public string Ward { get; set; } = string.Empty;

    public string AddressLine { get; set; } = string.Empty;

    public bool IsDefault { get; set; }
}
