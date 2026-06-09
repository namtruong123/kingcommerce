namespace KingCommerce.API.Auth.DTOs;

public class CurrentUserDto
{
    public Guid Id { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string Role { get; set; } = string.Empty;

    public List<string> Permissions { get; set; } = new List<string>();
}
