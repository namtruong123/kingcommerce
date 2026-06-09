namespace KingCommerce.API.DTOs.UserAddress;

using System.ComponentModel.DataAnnotations;

public class CreateUserAddressDto
{
    [Required]
    [StringLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    [Phone]
    [StringLength(20)]
    public string PhoneNumber { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string Province { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string District { get; set; } = string.Empty;

    [Required]
    [StringLength(100)]
    public string Ward { get; set; } = string.Empty;

    [Required]
    [StringLength(255)]
    public string AddressLine { get; set; } = string.Empty;

    public bool IsDefault { get; set; }
}
