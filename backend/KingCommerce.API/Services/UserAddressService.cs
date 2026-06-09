using KingCommerce.API.DTOs.UserAddress;
using KingCommerce.API.Data;
using KingCommerce.API.Entities;
using KingCommerce.API.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Services;

public class UserAddressService
{
    private readonly IUserAddressRepository _addressRepository;
    private readonly ApplicationDbContext _context;

    public UserAddressService(IUserAddressRepository addressRepository, ApplicationDbContext context)
    {
        _addressRepository = addressRepository;
        _context = context;
    }

    public async Task<UserAddressDto?> GetByIdAsync(Guid id)
    {
        var address = await _addressRepository.GetByIdAsync(id);
        return address != null ? MapToDto(address) : null;
    }

    public async Task<List<UserAddressDto>> GetByUserIdAsync(Guid userId)
    {
        var addresses = await _addressRepository.GetByUserIdAsync(userId);
        return addresses.Select(MapToDto).ToList();
    }

    public async Task<UserAddressDto?> GetDefaultAddressAsync(Guid userId)
    {
        var address = await _addressRepository.GetDefaultAddressAsync(userId);
        return address != null ? MapToDto(address) : null;
    }

    public async Task<UserAddressDto> CreateAsync(Guid userId, CreateUserAddressDto dto)
    {
        if (dto.IsDefault)
            await ClearDefaultAsync(userId);

        var address = new UserAddress
        {
            UserId = userId,
            FullName = dto.FullName,
            PhoneNumber = dto.PhoneNumber,
            Province = dto.Province,
            District = dto.District,
            Ward = dto.Ward,
            AddressLine = dto.AddressLine,
            IsDefault = dto.IsDefault
        };

        var created = await _addressRepository.CreateAsync(address);
        return MapToDto(created);
    }

    public async Task<UserAddressDto> UpdateAsync(Guid id, CreateUserAddressDto dto)
    {
        var address = await _addressRepository.GetByIdAsync(id);
        if (address == null)
            throw new KeyNotFoundException($"Address with id {id} not found");

        address.FullName = dto.FullName;
        address.PhoneNumber = dto.PhoneNumber;
        address.Province = dto.Province;
        address.District = dto.District;
        address.Ward = dto.Ward;
        address.AddressLine = dto.AddressLine;
        address.IsDefault = dto.IsDefault;

        var updated = await _addressRepository.UpdateAsync(address);
        return MapToDto(updated);
    }

    public async Task<UserAddressDto> UpdateAsync(Guid userId, Guid id, CreateUserAddressDto dto)
    {
        var address = await _context.UserAddresses.FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);
        if (address == null)
            throw new KeyNotFoundException($"Address with id {id} not found");

        if (dto.IsDefault)
            await ClearDefaultAsync(userId, id);

        address.FullName = dto.FullName;
        address.PhoneNumber = dto.PhoneNumber;
        address.Province = dto.Province;
        address.District = dto.District;
        address.Ward = dto.Ward;
        address.AddressLine = dto.AddressLine;
        address.IsDefault = dto.IsDefault;
        address.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return MapToDto(address);
    }

    public async Task<UserAddressDto> SetDefaultAsync(Guid userId, Guid id)
    {
        var address = await _context.UserAddresses.FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);
        if (address == null)
            throw new KeyNotFoundException($"Address with id {id} not found");

        await ClearDefaultAsync(userId, id);
        address.IsDefault = true;
        address.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return MapToDto(address);
    }

    public async Task DeleteAsync(Guid id)
    {
        await _addressRepository.DeleteAsync(id);
    }

    public async Task DeleteAsync(Guid userId, Guid id)
    {
        var address = await _context.UserAddresses.FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);
        if (address == null)
            throw new KeyNotFoundException($"Address with id {id} not found");

        address.IsDeleted = true;
        address.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    private async Task ClearDefaultAsync(Guid userId, Guid? exceptId = null)
    {
        var defaults = await _context.UserAddresses
            .Where(x => x.UserId == userId && x.IsDefault && (!exceptId.HasValue || x.Id != exceptId.Value))
            .ToListAsync();

        foreach (var item in defaults)
        {
            item.IsDefault = false;
            item.UpdatedAt = DateTime.UtcNow;
        }
    }

    private static UserAddressDto MapToDto(UserAddress address)
    {
        return new UserAddressDto
        {
            Id = address.Id,
            FullName = address.FullName,
            PhoneNumber = address.PhoneNumber,
            Province = address.Province,
            District = address.District,
            Ward = address.Ward,
            AddressLine = address.AddressLine,
            IsDefault = address.IsDefault
        };
    }
}
