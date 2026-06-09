using KingCommerce.API.Auth.JWT;
using KingCommerce.API.Entities;
using KingCommerce.API.Enums;
using Microsoft.EntityFrameworkCore;

namespace KingCommerce.API.Data.Seeders;

public class DataSeeder
{
    private static readonly string[] LegacyCosmeticCategorySlugs =
    [
        "trang-diem",
        "ma-hong",
        "nen-mat",
        "son-moi",
        "trang-diem-mat"
    ];

    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;

    public DataSeeder(ApplicationDbContext context, IPasswordHasher passwordHasher)
    {
        _context = context;
        _passwordHasher = passwordHasher;
    }

    public async Task SeedAsync()
    {
        await SeedPermissionsAsync();
        await SeedRolesAsync();
        await SeedRolePermissionsAsync();
        await SeedUsersAsync();
        await SeedCatalogAsync();
        await SeedVouchersAsync();
        await NormalizeSeedNamesAsync();
    }

    private async Task NormalizeSeedNamesAsync()
    {
        var categoryNames = new Dictionary<string, string>
        {
            ["cap"] = "Cáp & Dây kết nối",
            ["bo-chuyen"] = "Hub, Dock & Bộ chuyển đổi",
            ["thiet-bi-mang"] = "Thiết bị mạng",
            ["camera"] = "Camera & An ninh",
            ["ban-phim-chuot-gaming"] = "Bàn phím, Chuột & Gaming",
            ["phu-kien-may-tinh"] = "Phụ kiện máy tính",
            ["phu-kien-dien-thoai"] = "Phụ kiện điện thoại",
            ["am-thanh"] = "Âm thanh & Micro",
            ["luu-tru-doc-the"] = "Lưu trữ & Đọc thẻ",
            ["trinh-chieu-tv"] = "Thiết bị trình chiếu & TV",
            ["san-pham-khac"] = "Sản phẩm khác",
            ["cap-hdmi"] = "Cáp HDMI",
            ["cap-displayport"] = "Cáp DisplayPort",
            ["cap-type-c"] = "Cáp Type-C",
            ["cap-usb"] = "Cáp USB",
            ["cap-mang-lan"] = "Cáp mạng LAN",
            ["hub-usb"] = "Hub USB",
            ["hub-type-c"] = "Hub Type-C",
            ["hub-kvm"] = "Hub - KVM",
            ["ban-phim"] = "Bàn phím",
            ["ban-phim-co-day"] = "Bàn phím có dây",
            ["ban-phim-khong-day"] = "Bàn phím không dây",
            ["ban-phim-bluetooth"] = "Bàn phím Bluetooth",
            ["ban-phim-dual-mode"] = "Bàn phím Dual Mode",
            ["chuot"] = "Chuột",
            ["chuot-co-day"] = "Chuột có dây",
            ["chuot-khong-day"] = "Chuột không dây",
            ["chuot-bluetooth"] = "Chuột Bluetooth",
            ["combo-ban-phim-chuot"] = "Combo bàn phím chuột",
            ["lot-chuot"] = "Lót chuột",
            ["tai-nghe-gaming"] = "Tai nghe gaming"
        };

        var categories = await _context.Categories.Where(x => categoryNames.Keys.Contains(x.Slug)).ToListAsync();
        foreach (var category in categories)
        {
            category.Name = categoryNames[category.Slug];
            category.IsDeleted = false;
            category.UpdatedAt = DateTime.UtcNow;
        }

        var brandNames = new Dictionary<string, string>
        {
            ["unitek"] = "UNITEK",
            ["redragon"] = "REDRAGON",
            ["dtech"] = "DTECH",
            ["kingmaster"] = "KINGMASTER",
            ["m-pard"] = "M-PARD",
            ["mofii"] = "MOFII",
            ["mt-viki"] = "MT-VIKI",
            ["jedel"] = "JEDEL"
        };

        var brands = await _context.Brands.Where(x => brandNames.Keys.Contains(x.Slug)).ToListAsync();
        foreach (var brand in brands)
        {
            brand.Name = brandNames[brand.Slug];
            brand.IsDeleted = false;
            brand.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
    }

    private async Task SeedVouchersAsync()
    {
        var voucher = await _context.Vouchers.IgnoreQueryFilters().FirstOrDefaultAsync(x => x.Code == "FRIENDLY");
        if (voucher == null)
        {
            _context.Vouchers.Add(new Voucher
            {
                Code = "FRIENDLY",
                DiscountValue = 5,
                Type = VoucherType.Percentage,
                MaxDiscountAmount = 500000,
                MinOrderAmount = 0,
                UsageLimit = 1000,
                UsedCount = 0,
                StartDate = DateTime.UtcNow.AddDays(-1),
                EndDate = DateTime.UtcNow.AddYears(1),
                IsActive = true
            });
        }
        else
        {
            voucher.IsDeleted = false;
            voucher.IsActive = true;
            voucher.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
    }

    private async Task SeedPermissionsAsync()
    {
        var permissions = new List<Permission>
        {
            // Product permissions
            new Permission { Name = "product.view" },
            new Permission { Name = "product.create" },
            new Permission { Name = "product.update" },
            new Permission { Name = "product.delete" },
            new Permission { Name = "product.price.update" },
            new Permission { Name = "product.stock.update" },
            new Permission { Name = "product.import" },
            new Permission { Name = "product.export" },
            new Permission { Name = "product.approve" },
            new Permission { Name = "inventory.view" },
            new Permission { Name = "inventory.update" },
            new Permission { Name = "customer.view" },
            new Permission { Name = "chat.view" },
            new Permission { Name = "chat.update" },
            new Permission { Name = "content.view" },
            new Permission { Name = "content.create" },
            new Permission { Name = "content.update" },
            new Permission { Name = "content.delete" },
            new Permission { Name = "marketing.view" },
            new Permission { Name = "marketing.create" },
            new Permission { Name = "marketing.update" },
            new Permission { Name = "marketing.delete" },
            new Permission { Name = "report.view" },
            new Permission { Name = "report.export" },
            new Permission { Name = "quotation.view" },
            new Permission { Name = "quotation.create" },
            new Permission { Name = "quotation.update" },
            new Permission { Name = "quotation.delete" },
            new Permission { Name = "quotation.approve" },

            // Order permissions
            new Permission { Name = "order.view" },
            new Permission { Name = "order.create" },
            new Permission { Name = "order.update" },
            new Permission { Name = "order.delete" },

            // User management
            new Permission { Name = "user.manage" },
            new Permission { Name = "role.manage" },
            new Permission { Name = "permission.manage" },

            // Voucher
            new Permission { Name = "voucher.create" },
            new Permission { Name = "voucher.update" },
            new Permission { Name = "voucher.view" },
            new Permission { Name = "voucher.delete" },

            // Banner
            new Permission { Name = "banner.create" },
            new Permission { Name = "banner.update" },
            new Permission { Name = "banner.view" },
            new Permission { Name = "banner.delete" },

            // Payment
            new Permission { Name = "payment.view" },
            new Permission { Name = "payment.update" },

            // Analytics
            new Permission { Name = "analytics.view" },
            new Permission { Name = "dashboard.view" }
        };

        var existingPermissions = await _context.Permissions
            .IgnoreQueryFilters()
            .ToDictionaryAsync(x => x.Name);

        foreach (var permission in permissions)
        {
            if (existingPermissions.TryGetValue(permission.Name, out var existingPermission))
            {
                existingPermission.IsDeleted = false;
                existingPermission.UpdatedAt = DateTime.UtcNow;
                continue;
            }

            _context.Permissions.Add(permission);
        }

        await _context.SaveChangesAsync();
    }

    private async Task SeedRolesAsync()
    {
        var roles = new List<Role>
        {
            new Role { Name = "SuperAdmin" },
            new Role { Name = "Admin" },
            new Role { Name = "Director" },
            new Role { Name = "Manager" },
            new Role { Name = "Marketing" },
            new Role { Name = "Sales" },
            new Role { Name = "Sale" },
            new Role { Name = "Accountant" },
            new Role { Name = "Warehouse" },
            new Role { Name = "Kho" },
            new Role { Name = "Content" },
            new Role { Name = "Viewer" },
            new Role { Name = "Customer" }
        };

        var existingRoles = await _context.Roles
            .IgnoreQueryFilters()
            .ToDictionaryAsync(x => x.Name);

        foreach (var role in roles)
        {
            if (existingRoles.TryGetValue(role.Name, out var existingRole))
            {
                existingRole.IsDeleted = false;
                existingRole.UpdatedAt = DateTime.UtcNow;
                continue;
            }

            _context.Roles.Add(role);
        }

        await _context.SaveChangesAsync();
    }

    private async Task SeedRolePermissionsAsync()
    {
        var permissions = await _context.Permissions.ToListAsync();
        var roles = await _context.Roles.ToListAsync();

        var superAdminRole = roles.FirstOrDefault(x => x.Name == "SuperAdmin");
        var adminRole = roles.FirstOrDefault(x => x.Name == "Admin");
        var directorRole = roles.FirstOrDefault(x => x.Name == "Director");
        var managerRole = roles.FirstOrDefault(x => x.Name == "Manager");
        var marketingRole = roles.FirstOrDefault(x => x.Name == "Marketing");
        var salesRole = roles.FirstOrDefault(x => x.Name == "Sales");
        var saleRole = roles.FirstOrDefault(x => x.Name == "Sale");
        var accountantRole = roles.FirstOrDefault(x => x.Name == "Accountant");
        var warehouseRole = roles.FirstOrDefault(x => x.Name == "Warehouse");
        var khoRole = roles.FirstOrDefault(x => x.Name == "Kho");
        var contentRole = roles.FirstOrDefault(x => x.Name == "Content");
        var viewerRole = roles.FirstOrDefault(x => x.Name == "Viewer");
        var customerRole = roles.FirstOrDefault(x => x.Name == "Customer");

        var rolePermissions = new List<RolePermission>();

        // SuperAdmin - All permissions
        foreach (var permission in permissions)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = superAdminRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Admin - All permissions
        foreach (var permission in permissions)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = adminRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Director - All permissions
        foreach (var permission in permissions)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = directorRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Manager - Most admin permissions except access control by default
        var managerPerms = permissions.Where(x =>
            x.Name != "role.manage" &&
            x.Name != "permission.manage"
        ).ToList();

        foreach (var permission in managerPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = managerRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Marketing - campaign, voucher and banner management
        var marketingPerms = permissions.Where(x => 
            x.Name.StartsWith("voucher") || 
            x.Name.StartsWith("banner") ||
            x.Name.StartsWith("marketing") ||
            x.Name == "dashboard.view"
        ).ToList();

        foreach (var permission in marketingPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = marketingRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Sales - order, quotation, customer and chat. No product deletion.
        var salesPerms = permissions.Where(x => 
            x.Name.StartsWith("order") ||
            x.Name.StartsWith("quotation") ||
            x.Name == "customer.view" ||
            x.Name.StartsWith("chat") ||
            x.Name == "product.view" ||
            x.Name == "dashboard.view"
        ).ToList();

        foreach (var permission in salesPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = salesRole!.Id,
                PermissionId = permission.Id
            });
        }

        foreach (var permission in salesPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = saleRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Accountant - Payment + Analytics
        var accountantPerms = permissions.Where(x => 
            x.Name.StartsWith("payment") ||
            x.Name == "analytics.view"
        ).ToList();

        foreach (var permission in accountantPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = accountantRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Warehouse - view products and update stock only.
        var warehousePerms = permissions.Where(x =>
            x.Name == "product.view" ||
            x.Name == "product.stock.update" ||
            x.Name == "inventory.view" ||
            x.Name == "inventory.update" ||
            x.Name == "dashboard.view"
        ).ToList();

        foreach (var permission in warehousePerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = warehouseRole!.Id,
                PermissionId = permission.Id
            });
        }

        foreach (var permission in warehousePerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = khoRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Content - news/banner/content only.
        var contentPerms = permissions.Where(x =>
            x.Name.StartsWith("content") ||
            x.Name.StartsWith("banner") ||
            x.Name == "dashboard.view"
        ).ToList();

        foreach (var permission in contentPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = contentRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Viewer - read-only dashboard/report/catalog access.
        var viewerPerms = permissions.Where(x =>
            x.Name.EndsWith(".view") ||
            x.Name == "dashboard.view"
        ).ToList();

        foreach (var permission in viewerPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = viewerRole!.Id,
                PermissionId = permission.Id
            });
        }

        // Customer - View products + orders
        var customerPerms = permissions.Where(x => 
            x.Name == "product.view" ||
            x.Name == "order.view" ||
            x.Name == "order.create"
        ).ToList();

        foreach (var permission in customerPerms)
        {
            rolePermissions.Add(new RolePermission
            {
                RoleId = customerRole!.Id,
                PermissionId = permission.Id
            });
        }

        var managedRoleIds = roles
            .Where(x => new[]
            {
                "SuperAdmin", "Admin", "Director", "Manager", "Marketing", "Sales", "Sale",
                "Accountant", "Warehouse", "Kho", "Content", "Viewer", "Customer"
            }.Contains(x.Name))
            .Select(x => x.Id)
            .ToHashSet();

        var desiredKeys = rolePermissions
            .Select(x => $"{x.RoleId}:{x.PermissionId}")
            .ToHashSet();

        var existingRolePermissions = await _context.RolePermissions
            .Where(x => managedRoleIds.Contains(x.RoleId))
            .ToListAsync();

        var staleRolePermissions = existingRolePermissions
            .Where(x => !desiredKeys.Contains($"{x.RoleId}:{x.PermissionId}"))
            .ToList();

        if (staleRolePermissions.Any())
            _context.RolePermissions.RemoveRange(staleRolePermissions);

        var existingKeys = existingRolePermissions
            .Select(x => $"{x.RoleId}:{x.PermissionId}")
            .ToHashSet();

        var missingRolePermissions = rolePermissions
            .Where(x => !existingKeys.Contains($"{x.RoleId}:{x.PermissionId}"))
            .ToList();

        _context.RolePermissions.AddRange(missingRolePermissions);
        await _context.SaveChangesAsync();
    }

    private async Task SeedUsersAsync()
    {
        var roles = await _context.Roles.ToListAsync();
        var superAdminRole = roles.FirstOrDefault(x => x.Name == "SuperAdmin");
        var adminRole = roles.FirstOrDefault(x => x.Name == "Admin");
        var customerRole = roles.FirstOrDefault(x => x.Name == "Customer");

        await EnsureUserAsync("Super Admin", "superadmin@kingcommerce.com", "SuperAdmin123!", "0123456789", superAdminRole!.Id);
        await EnsureUserAsync("Admin User", "admin@kingcommerce.com", "Admin123!", "0123456788", adminRole!.Id);
        await EnsureUserAsync("Customer User", "customer@kingcommerce.com", "Customer123!", "0123456787", customerRole!.Id);

        await _context.SaveChangesAsync();

        async Task EnsureUserAsync(string fullName, string email, string password, string phoneNumber, Guid roleId)
        {
            var normalizedEmail = email.Trim().ToLower();
            var user = await _context.Users.FirstOrDefaultAsync(x => x.Email.ToLower() == normalizedEmail);

            if (user is null)
            {
                _context.Users.Add(new User
                {
                    FullName = fullName,
                    Email = normalizedEmail,
                    PasswordHash = _passwordHasher.HashPassword(password),
                    PhoneNumber = phoneNumber,
                    IsActive = true,
                    RoleId = roleId
                });
                return;
            }

            user.FullName = fullName;
            user.Email = normalizedEmail;
            user.PasswordHash = _passwordHasher.HashPassword(password);
            user.PhoneNumber = phoneNumber;
            user.IsActive = true;
            user.RoleId = roleId;
            user.IsDeleted = false;
            user.UpdatedAt = DateTime.UtcNow;
        }
    }

    private async Task SeedCatalogAsync()
    {
        var categories = new (string Name, string Slug)[]
        {
            ("Bàn phím", "ban-phim"),
            ("Chuột", "chuot"),
            ("Bộ bàn phím chuột", "combo"),
            ("Lót chuột", "lot-chuot"),
            ("Cáp", "cap"),
            ("Bộ chuyển", "bo-chuyen"),
            ("Hub - KVM", "hub-kvm"),
            ("Thiết bị mạng", "thiet-bi-mang"),
            ("Camera", "camera"),
            ("Âm thanh", "am-thanh")
        };

        foreach (var item in categories)
        {
            if (!await _context.Categories.AnyAsync(x => x.Slug == item.Slug))
            {
                _context.Categories.Add(new Category { Name = item.Name, Slug = item.Slug });
            }
        }

        await _context.SaveChangesAsync();

        var brands = new (string Name, string Slug, string Logo)[]
        {
            ("UNITEK", "unitek", "/images/brand/unitek.svg"),
            ("MT-VIKI", "mt-viki", "/images/brand/mt-viki.svg"),
            ("M-PARD", "m-pard", "/images/brand/mpard.svg"),
            ("DTECH", "dtech", "/images/brand/dtech.svg"),
            ("KINGMASTER", "kingmaster", "/images/brand/kingmaster.svg"),
            ("MOFII", "mofii", "/images/brand/mofii.svg"),
            ("JEDEL", "jedel", "/images/brand/jedel.svg"),
            ("Kisonli", "kisonli", "/images/brand/kisonli.svg"),
            ("R8", "r8", "/images/brand/r8.svg")
        };

        foreach (var item in brands)
        {
            if (!await _context.Brands.AnyAsync(x => x.Slug == item.Slug))
            {
                _context.Brands.Add(new Brand { Name = item.Name, Slug = item.Slug, Logo = item.Logo });
            }
        }

        await _context.SaveChangesAsync();

        var normalizedCategoryMap = await SeedHuyPhatCategoryTreeAsync();

        if (!await _context.Products.AnyAsync())
        {
            var brandMap = await _context.Brands.ToDictionaryAsync(x => x.Slug, x => x.Id);
            var products = BuildCatalogProducts(normalizedCategoryMap, brandMap);

            _context.Products.AddRange(products);
            await _context.SaveChangesAsync();
        }

        await AssignSeedProductCategoriesAsync(normalizedCategoryMap);
        await RemoveLegacyCosmeticCategoriesAsync();
    }

    private async Task RemoveLegacyCosmeticCategoriesAsync()
    {
        var categories = await _context.Categories
            .IgnoreQueryFilters()
            .Where(x => LegacyCosmeticCategorySlugs.Contains(x.Slug) && !x.IsDeleted)
            .ToListAsync();

        if (categories.Count == 0)
            return;

        foreach (var category in categories)
        {
            category.IsDeleted = true;
            category.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
    }

    private async Task<Dictionary<string, Guid>> SeedHuyPhatCategoryTreeAsync()
    {
        var categoryMap = await _context.Categories.ToDictionaryAsync(x => x.Slug, x => x);

        async Task<Category> EnsureCategory(string name, string slug, string? parentSlug = null)
        {
            categoryMap.TryGetValue(slug, out var category);

            if (category is null)
            {
                category = new Category { Name = name, Slug = slug };
                _context.Categories.Add(category);
                categoryMap[slug] = category;
            }

            category.Name = name;
            category.ParentId = parentSlug is null ? null : categoryMap[parentSlug].Id;
            category.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return category;
        }

        await EnsureCategory("Cáp & Dây kết nối", "cap");
        await EnsureCategory("Hub, Dock & Bộ chuyển đổi", "bo-chuyen");
        await EnsureCategory("Thiết bị mạng", "thiet-bi-mang");
        await EnsureCategory("Camera & An ninh", "camera");
        await EnsureCategory("Bàn phím, Chuột & Gaming", "ban-phim-chuot-gaming");
        await EnsureCategory("Phụ kiện máy tính", "phu-kien-may-tinh");
        await EnsureCategory("Phụ kiện điện thoại", "phu-kien-dien-thoai");
        await EnsureCategory("Âm thanh & Micro", "am-thanh");
        await EnsureCategory("Lưu trữ & Đọc thẻ", "luu-tru-doc-the");
        await EnsureCategory("Thiết bị trình chiếu & TV", "trinh-chieu-tv");
        await EnsureCategory("Dụng cụ & Thiết bị khác", "san-pham-khac");

        var children = new (string Parent, string Name, string Slug)[]
        {
            ("cap", "Cáp HDMI", "cap-hdmi"),
            ("cap", "Cáp VGA", "cap-vga"),
            ("cap", "Cáp DisplayPort", "cap-displayport"),
            ("cap", "Cáp DVI", "cap-dvi"),
            ("cap", "Cáp Type-C", "cap-type-c"),
            ("cap", "Cáp USB", "cap-usb"),
            ("cap", "Cáp USB 2.0", "cap-usb-2-0"),
            ("cap", "Cáp USB 3.0", "cap-usb-3-0"),
            ("cap", "Cáp mạng LAN", "cap-mang-lan"),
            ("cap", "Cáp mạng CAT5", "cap-mang-cat5"),
            ("cap", "Cáp mạng CAT6", "cap-mang-cat6"),
            ("cap", "Cáp mạng CAT7", "cap-mang-cat7"),
            ("cap", "Cáp mạng CAT8", "cap-mang-cat8"),
            ("cap", "Cáp âm thanh / loa", "cap-am-thanh-loa"),
            ("cap", "Cáp nguồn", "cap-nguon"),
            ("cap", "Cáp máy in", "cap-may-in"),
            ("cap", "Cáp camera / BNC", "cap-camera-bnc"),
            ("cap", "Cáp SATA / HDD", "cap-sata-hdd"),

            ("bo-chuyen", "Hub USB", "hub-usb"),
            ("bo-chuyen", "Hub Type-C", "hub-type-c"),
            ("bo-chuyen", "Hub - KVM", "hub-kvm"),
            ("bo-chuyen", "Docking Station", "docking-station"),
            ("bo-chuyen", "Đầu chuyển HDMI", "dau-chuyen-hdmi"),
            ("bo-chuyen", "Đầu chuyển VGA", "dau-chuyen-vga"),
            ("bo-chuyen", "Đầu chuyển USB", "dau-chuyen-usb"),
            ("bo-chuyen", "Đầu chuyển Type-C", "dau-chuyen-type-c"),
            ("bo-chuyen", "Bộ chuyển AV / SDI / BNC", "bo-chuyen-av-sdi-bnc"),
            ("bo-chuyen", "Switch HDMI / VGA / USB", "switch-hdmi-vga-usb"),
            ("bo-chuyen", "KVM Switch", "kvm-switch"),
            ("bo-chuyen", "Bộ nối dài HDMI / USB / VGA / AV", "bo-noi-dai-hdmi-usb-vga-av"),

            ("thiet-bi-mang", "Router / Switch mạng", "router-switch-mang"),
            ("thiet-bi-mang", "Wi-Fi", "wi-fi"),
            ("thiet-bi-mang", "Đầu mạng RJ45", "dau-mang-rj45"),
            ("thiet-bi-mang", "Patch Panel", "patch-panel"),
            ("thiet-bi-mang", "Linh kiện mạng", "linh-kien-mang"),
            ("thiet-bi-mang", "Cáp mạng cuộn", "cap-mang-cuon"),
            ("thiet-bi-mang", "Cáp mạng bấm sẵn", "cap-mang-bam-san"),
            ("thiet-bi-mang", "Máy chấm công", "may-cham-cong"),
            ("thiet-bi-mang", "Kiểm soát cửa", "kiem-soat-cua"),
            ("thiet-bi-mang", "Khóa cửa thông minh", "khoa-cua-thong-minh"),

            ("camera", "Camera quan sát", "camera-quan-sat"),
            ("camera", "Camera IP", "camera-ip"),
            ("camera", "Camera Analog", "camera-analog"),
            ("camera", "Camera AHD", "camera-ahd"),
            ("camera", "Camera HDCVI", "camera-hdcvi"),
            ("camera", "Camera hành trình", "camera-hanh-trinh"),
            ("camera", "Webcam", "webcam"),
            ("camera", "Đầu ghi camera", "dau-ghi-camera"),
            ("camera", "Phụ kiện camera", "phu-kien-camera"),
            ("camera", "Đầu BNC", "dau-bnc"),
            ("camera", "Nguồn camera", "nguon-camera"),

            ("ban-phim-chuot-gaming", "Bàn phím", "ban-phim"),
            ("ban-phim-chuot-gaming", "Bàn phím có dây", "ban-phim-co-day"),
            ("ban-phim-chuot-gaming", "Bàn phím không dây", "ban-phim-khong-day"),
            ("ban-phim-chuot-gaming", "Bàn phím Bluetooth", "ban-phim-bluetooth"),
            ("ban-phim-chuot-gaming", "Chuột", "chuot"),
            ("ban-phim-chuot-gaming", "Chuột có dây", "chuot-co-day"),
            ("ban-phim-chuot-gaming", "Chuột không dây", "chuot-khong-day"),
            ("ban-phim-chuot-gaming", "Chuột Bluetooth", "chuot-bluetooth"),
            ("ban-phim-chuot-gaming", "Combo bàn phím chuột", "combo"),
            ("ban-phim-chuot-gaming", "Lót chuột", "lot-chuot"),
            ("ban-phim-chuot-gaming", "Tay cầm chơi game", "tay-cam-choi-game"),
            ("ban-phim-chuot-gaming", "Tai nghe gaming", "tai-nghe-gaming"),
            ("ban-phim-chuot-gaming", "Ghế gaming", "ghe-gaming"),

            ("phu-kien-may-tinh", "Sạc laptop", "sac-laptop"),
            ("phu-kien-may-tinh", "Cáp sạc MacBook", "cap-sac-macbook"),
            ("phu-kien-may-tinh", "Túi laptop", "tui-laptop"),
            ("phu-kien-may-tinh", "Bàn laptop", "ban-laptop"),
            ("phu-kien-may-tinh", "Đế tản nhiệt laptop", "de-tan-nhiet-laptop"),
            ("phu-kien-may-tinh", "Fan CPU", "fan-cpu"),
            ("phu-kien-may-tinh", "Fan case", "fan-case"),
            ("phu-kien-may-tinh", "Keo tản nhiệt", "keo-tan-nhiet"),
            ("phu-kien-may-tinh", "Case máy tính", "case-may-tinh"),
            ("phu-kien-may-tinh", "Nguồn máy tính", "nguon-may-tinh"),
            ("phu-kien-may-tinh", "Box SSD / HDD", "box-ssd-hdd"),
            ("phu-kien-may-tinh", "USB lưu trữ", "usb-luu-tru"),
            ("phu-kien-may-tinh", "Khóa laptop", "khoa-laptop"),

            ("phu-kien-dien-thoai", "Sạc điện thoại", "sac-dien-thoai"),
            ("phu-kien-dien-thoai", "Cáp sạc điện thoại", "cap-sac-dien-thoai"),
            ("phu-kien-dien-thoai", "Pin sạc dự phòng", "pin-sac-du-phong"),
            ("phu-kien-dien-thoai", "Tai nghe điện thoại", "tai-nghe-dien-thoai"),
            ("phu-kien-dien-thoai", "Đế điện thoại", "de-dien-thoai"),
            ("phu-kien-dien-thoai", "Sạc xe hơi", "sac-xe-hoi"),
            ("phu-kien-dien-thoai", "Ốp lưng", "op-lung"),
            ("phu-kien-dien-thoai", "Dán màn hình", "dan-man-hinh"),
            ("phu-kien-dien-thoai", "Gậy chụp hình", "gay-chup-hinh"),
            ("phu-kien-dien-thoai", "Kính thực tế ảo", "kinh-thuc-te-ao"),

            ("am-thanh", "Loa vi tính", "loa-vi-tinh"),
            ("am-thanh", "Loa Bluetooth", "loa-bluetooth"),
            ("am-thanh", "Loa kéo", "loa-keo"),
            ("am-thanh", "Loa đa năng", "loa-da-nang"),
            ("am-thanh", "Micro", "micro"),
            ("am-thanh", "Micro Bluetooth", "micro-bluetooth"),
            ("am-thanh", "Giá đỡ micro", "gia-do-micro"),
            ("am-thanh", "Phụ kiện âm thanh", "phu-kien-am-thanh"),

            ("luu-tru-doc-the", "Thẻ nhớ", "the-nho"),
            ("luu-tru-doc-the", "Đầu đọc thẻ", "dau-doc-the"),
            ("luu-tru-doc-the", "Card Reader USB 2.0", "card-reader-usb-2-0"),
            ("luu-tru-doc-the", "Card Reader USB 3.0", "card-reader-usb-3-0"),
            ("luu-tru-doc-the", "Box HDD / SSD", "box-hdd-ssd"),

            ("trinh-chieu-tv", "TV Box Android", "tv-box-android"),
            ("trinh-chieu-tv", "Wi-Fi Display", "wi-fi-display"),
            ("trinh-chieu-tv", "Bút trình chiếu", "but-trinh-chieu"),
            ("trinh-chieu-tv", "Bộ chuyển PC to TV", "bo-chuyen-pc-to-tv"),
            ("trinh-chieu-tv", "Phụ kiện trình chiếu", "phu-kien-trinh-chieu"),

            ("san-pham-khac", "Bộ vít", "bo-vit"),
            ("san-pham-khac", "Tester", "tester"),
            ("san-pham-khac", "Kềm", "kem"),
            ("san-pham-khac", "Ổ điện", "o-dien"),
            ("san-pham-khac", "Đèn", "den"),
            ("san-pham-khac", "Quạt", "quat"),
            ("san-pham-khac", "Máy hút bụi", "may-hut-bui"),
            ("san-pham-khac", "Đồng hồ thông minh", "dong-ho-thong-minh"),
            ("san-pham-khac", "Sản phẩm khác", "khac")
        };

        foreach (var child in children)
        {
            await EnsureCategory(child.Name, child.Slug, child.Parent);
        }

        return categoryMap.ToDictionary(x => x.Key, x => x.Value.Id);
    }

    private async Task AssignSeedProductCategoriesAsync(Dictionary<string, Guid> categories)
    {
        var productCategoryMap = new Dictionary<string, string>
        {
            ["cap-hdmi-unitek-2m-4k-60hz"] = "cap-hdmi",
            ["cap-hdmi-dtech-5m-2-0"] = "cap-hdmi",
            ["cap-type-c-kingmaster-100w"] = "cap-type-c",
            ["cap-mang-lan-cat6-unitek-10m"] = "cap-mang-cat6",
            ["cap-am-thanh-kisonli-3-5mm-1-5m"] = "cap-am-thanh-loa",
            ["cap-displayport-dtech-1-8m-2k-144hz"] = "cap-displayport",
            ["cap-usb-noi-dai-unitek-3m"] = "cap-usb-2-0",
            ["cap-vga-mt-viki-3m"] = "cap-vga",
            ["cap-usb-c-to-hdmi-unitek-4k"] = "dau-chuyen-type-c",
            ["cap-nguon-so-8-dtech-1-5m"] = "cap-nguon",

            ["bo-chuyen-type-c-hub-unitek-6-in-1"] = "hub-type-c",
            ["bo-chuyen-hdmi-sang-vga-dtech-audio"] = "dau-chuyen-hdmi",
            ["bo-chuyen-usb-sang-lan-unitek-gigabit"] = "dau-chuyen-usb",
            ["bo-chuyen-mini-displayport-hdmi-kingmaster-4k"] = "dau-chuyen-hdmi",
            ["bo-chuyen-usb-c-sang-vga-mt-viki"] = "dau-chuyen-type-c",
            ["bo-chuyen-hdmi-splitter-mt-viki-1-ra-2"] = "switch-hdmi-vga-usb",
            ["bo-chuyen-vga-sang-hdmi-dtech"] = "dau-chuyen-vga",
            ["bo-chuyen-capture-hdmi-ezcap-1080p"] = "bo-chuyen-av-sdi-bnc",
            ["bo-chuyen-hdmi-extender-mt-viki-60m"] = "bo-noi-dai-hdmi-usb-vga-av",
            ["bo-chuyen-optical-sang-rca-kisonli"] = "phu-kien-am-thanh",

            ["ban-phim-mofii-sweet-wireless-fullsize"] = "ban-phim-khong-day",
            ["ban-phim-jedel-k500-gia-co-led-rgb"] = "ban-phim-co-day",
            ["ban-phim-kingmaster-km980-van-phong"] = "ban-phim-co-day",
            ["ban-phim-mofii-candy-bluetooth-compact"] = "ban-phim-bluetooth",
            ["ban-phim-r8-1822-usb-thiet-ke-mong"] = "ban-phim-co-day",
            ["ban-phim-m-pard-mk45-co-mini-68-phim"] = "ban-phim-co-day",
            ["ban-phim-jedel-k11-wireless-sieu-mong"] = "ban-phim-khong-day",
            ["ban-phim-kingmaster-km101-mini-pos"] = "ban-phim-co-day",
            ["ban-phim-mofii-retro-round-keycap"] = "ban-phim-khong-day",
            ["ban-phim-r8-kb-189-den-nen-7-mau"] = "ban-phim-co-day",

            ["chuot-jedel-w920-khong-day-silent"] = "chuot-khong-day",
            ["chuot-m-pard-m8-gaming-rgb-7200dpi"] = "chuot-co-day",
            ["chuot-kingmaster-km200-van-phong-co-day"] = "chuot-co-day",
            ["chuot-mofii-candy-wireless-pastel"] = "chuot-khong-day",
            ["chuot-r8-1618-led-gaming"] = "chuot-co-day",
            ["chuot-jedel-gm660-gaming-cong-thai-hoc"] = "chuot-co-day",
            ["chuot-m-pard-m20-dual-mode-bluetooth"] = "chuot-bluetooth",
            ["chuot-kingmaster-km500-silent-type-c"] = "chuot-khong-day",
            ["chuot-mofii-m3-mini-wireless"] = "chuot-khong-day",
            ["chuot-r8-m168-usb-doi-xung"] = "chuot-co-day",

            ["combo-ban-phim-chuot-mofii-sweet-wireless"] = "combo",
            ["combo-ban-phim-chuot-kingmaster-km120"] = "combo",
            ["combo-ban-phim-chuot-jedel-wireless-silent"] = "combo",
            ["combo-ban-phim-chuot-r8-gaming-led-rgb"] = "combo",
            ["combo-ban-phim-chuot-m-pard-game-net"] = "combo",

            ["lot-chuot-m-pard-speed-800x300"] = "lot-chuot",
            ["lot-chuot-jedel-rgb-ban-lon"] = "lot-chuot",
            ["lot-chuot-kingmaster-van-phong-size-m"] = "lot-chuot",
            ["lot-chuot-r8-control-fps"] = "lot-chuot",
            ["lot-chuot-mofii-pastel-deskmat"] = "lot-chuot",

            ["kvm-switch-mt-viki-2-port-hdmi-usb"] = "kvm-switch",
            ["kvm-switch-mt-viki-4-port-hdmi"] = "kvm-switch",
            ["hub-usb-3-0-unitek-4-cong-vo-nhom"] = "hub-usb",
            ["hub-type-c-dtech-8-in-1-hdmi-lan"] = "hub-type-c",
            ["kvm-switch-hdmi-kingmaster-2-may-1-man-4k"] = "kvm-switch",
            ["hub-usb-c-unitek-10gbps-4-cong"] = "hub-type-c",
            ["kvm-vga-mt-viki-2-port-kem-day"] = "kvm-switch",
            ["hub-usb-dtech-7-cong-co-nguon-phu"] = "hub-usb",
            ["kvm-displayport-mt-viki-2-port-2k-144hz"] = "kvm-switch",
            ["hub-chuyen-doi-kingmaster-usb-c-mini-5-in-1"] = "hub-type-c"
        };

        var productSlugs = productCategoryMap.Keys.ToList();
        var products = await _context.Products
            .Where(x => productSlugs.Contains(x.Slug))
            .ToListAsync();

        foreach (var product in products)
        {
            var categorySlug = NormalizeSeedProductCategorySlug(productCategoryMap[product.Slug]);
            if (categories.TryGetValue(categorySlug, out var categoryId))
            {
                product.CategoryId = categoryId;
                product.UpdatedAt = DateTime.UtcNow;
            }
        }

        await _context.SaveChangesAsync();
    }

    private static string NormalizeSeedProductCategorySlug(string categorySlug)
    {
        if (categorySlug.StartsWith("cap-"))
            return "cap";

        if (categorySlug.StartsWith("hub-") ||
            categorySlug.StartsWith("dau-chuyen-") ||
            categorySlug.StartsWith("switch-") ||
            categorySlug.StartsWith("kvm-") ||
            categorySlug.StartsWith("docking-") ||
            categorySlug.StartsWith("bo-noi-dai-") ||
            categorySlug.StartsWith("bo-chuyen-"))
            return "bo-chuyen";

        if (categorySlug.StartsWith("ban-phim-"))
            return "ban-phim";

        if (categorySlug.StartsWith("chuot-"))
            return "chuot";

        return categorySlug;
    }

    private static List<Product> BuildCatalogProducts(
        Dictionary<string, Guid> categories,
        Dictionary<string, Guid> brands)
    {
        return new List<Product>
        {
            Product("Cáp HDMI UNITEK 2M hỗ trợ 4K 60Hz vỏ dù chống nhiễu", "cap-hdmi-unitek-2m-4k-60hz", "unitek", "cap", "HDMI 2.0 | 4K 60Hz | 2M", "/images/products/cap-hdmi-unitek-2m.webp", 159000, 199000, 4.8m, 120, 530, "Bán chạy", 50),
            Product("Cáp HDMI DTECH 5M chuẩn 2.0 dùng cho màn hình và máy chiếu", "cap-hdmi-dtech-5m-2-0", "dtech", "cap", "HDMI 2.0 | 4K | 5M", "/images/products/cap-hdmi-dtech-5m.webp", 249000, 299000, 4.7m, 86, 340, "4K", 35),
            Product("Cáp Type-C to Type-C KINGMASTER 100W sạc nhanh dữ liệu", "cap-type-c-kingmaster-100w", "kingmaster", "cap", "USB-C | PD 100W | 1.5M", "/images/products/cap-type-c-kingmaster-100w.webp", 129000, 169000, 4.6m, 72, 410, "100W", 80),
            Product("Cáp mạng LAN Cat6 UNITEK 10M bấm sẵn đầu chống gãy", "cap-mang-lan-cat6-unitek-10m", "unitek", "cap", "Cat6 | 1Gbps | 10M", "/images/products/cap-lan-cat6-unitek-10m.webp", 99000, 129000, 4.9m, 210, 1250, "LAN", 120),
            Product("Cáp âm thanh 3.5mm Kisonli dài 1.5M lõi đồng ổn định", "cap-am-thanh-kisonli-3-5mm-1-5m", "kisonli", "cap", "AUX 3.5mm | 1.5M", "/images/products/cap-aux-kisonli-1-5m.webp", 45000, null, 4.4m, 28, 230, "Giá tốt", 65),
            Product("Cáp DisplayPort to DisplayPort DTECH 1.8M hỗ trợ 2K 144Hz", "cap-displayport-dtech-1-8m-2k-144hz", "dtech", "cap", "DisplayPort | 2K 144Hz | 1.8M", "/images/products/cap-displayport-dtech-1-8m.webp", 189000, 239000, 4.7m, 55, 180, "Gaming", 28),
            Product("Cáp USB nối dài UNITEK 3M dùng cho camera và máy in", "cap-usb-noi-dai-unitek-3m", "unitek", "cap", "USB 2.0 | 3M | Extender", "/images/products/cap-usb-noi-dai-unitek-3m.webp", 79000, null, null, 0, 96, "Mới", 42),
            Product("Cáp VGA MT-VIKI 3M chống nhiễu cho máy chiếu văn phòng", "cap-vga-mt-viki-3m", "mt-viki", "cap", "VGA | 1080p | 3M", "/images/products/cap-vga-mt-viki-3m.webp", 89000, 115000, 4.5m, 43, 310, "Văn phòng", 0, "out_of_stock"),
            Product("Cáp USB-C to HDMI UNITEK xuất hình 4K cho laptop", "cap-usb-c-to-hdmi-unitek-4k", "unitek", "cap", "USB-C | HDMI | 4K 30Hz", "/images/products/cap-usbc-hdmi-unitek.webp", 349000, 429000, 4.8m, 97, 450, "Hot", 24),
            Product("Cáp nguồn số 8 DTECH 1.5M cho adapter và thiết bị văn phòng", "cap-nguon-so-8-dtech-1-5m", "dtech", "cap", "AC Power | 1.5M", "/images/products/cap-nguon-so-8-dtech.webp", 39000, null, 4.3m, 19, 520, "Phổ thông", 200),

            Product("Bộ chuyển Type-C Hub UNITEK 6 in 1 HDMI LAN USB PD", "bo-chuyen-type-c-hub-unitek-6-in-1", "unitek", "bo-chuyen", "USB-C Hub | HDMI | LAN | PD", "/images/products/hub-type-c-unitek-6-in-1.webp", 690000, 790000, 4.8m, 112, 760, "Hub", 40),
            Product("Bộ chuyển HDMI sang VGA DTECH có audio nguồn phụ", "bo-chuyen-hdmi-sang-vga-dtech-audio", "dtech", "bo-chuyen", "HDMI to VGA | Audio | 1080p", "/images/products/hdmi-to-vga-dtech.webp", 149000, 189000, 4.6m, 81, 640, "VGA", 55),
            Product("Bộ chuyển USB sang LAN UNITEK Gigabit cho laptop mỏng", "bo-chuyen-usb-sang-lan-unitek-gigabit", "unitek", "bo-chuyen", "USB 3.0 | LAN Gigabit", "/images/products/usb-to-lan-unitek.webp", 299000, 349000, 4.7m, 74, 390, "LAN", 38),
            Product("Bộ chuyển Mini DisplayPort sang HDMI KINGMASTER 4K", "bo-chuyen-mini-displayport-hdmi-kingmaster-4k", "kingmaster", "bo-chuyen", "Mini DP | HDMI | 4K", "/images/products/mini-dp-hdmi-kingmaster.webp", 219000, null, 4.5m, 33, 120, "4K", 20),
            Product("Bộ chuyển USB-C sang VGA MT-VIKI cho trình chiếu", "bo-chuyen-usb-c-sang-vga-mt-viki", "mt-viki", "bo-chuyen", "USB-C | VGA | 1080p", "/images/products/usbc-to-vga-mt-viki.webp", 269000, 329000, 4.6m, 46, 250, "Máy chiếu", 32),
            Product("Bộ chuyển HDMI splitter MT-VIKI 1 ra 2 hỗ trợ Full HD", "bo-chuyen-hdmi-splitter-mt-viki-1-ra-2", "mt-viki", "bo-chuyen", "HDMI Splitter | 1x2 | 1080p", "/images/products/hdmi-splitter-mt-viki-1x2.webp", 330000, 390000, 4.7m, 69, 210, "Dự án", 18),
            Product("Bộ chuyển VGA sang HDMI DTECH có cấp nguồn USB", "bo-chuyen-vga-sang-hdmi-dtech", "dtech", "bo-chuyen", "VGA to HDMI | USB Power", "/images/products/vga-to-hdmi-dtech.webp", 235000, null, null, 0, 88, "Mới", 26),
            Product("Bộ chuyển Capture HDMI Ezcap 1080p cho livestream", "bo-chuyen-capture-hdmi-ezcap-1080p", "kingmaster", "bo-chuyen", "HDMI Capture | 1080p | USB", "/images/products/capture-hdmi-ezcap.webp", 420000, 520000, 4.4m, 38, 130, "Capture", 12),
            Product("Bộ chuyển HDMI extender MT-VIKI qua LAN 60M", "bo-chuyen-hdmi-extender-mt-viki-60m", "mt-viki", "bo-chuyen", "HDMI Extender | LAN | 60M", "/images/products/hdmi-extender-mt-viki-60m.webp", 850000, 990000, 4.6m, 42, 95, "Extender", 9),
            Product("Bộ chuyển âm thanh optical sang RCA Kisonli cho loa cũ", "bo-chuyen-optical-sang-rca-kisonli", "kisonli", "bo-chuyen", "Optical | RCA | DAC", "/images/products/optical-to-rca-kisonli.webp", 260000, null, 4.3m, 24, 75, "Âm thanh", 15),

            Product("Bàn phím MOFII Sweet Wireless fullsize màu pastel", "ban-phim-mofii-sweet-wireless-fullsize", "mofii", "ban-phim", "Wireless | Fullsize | Pastel", "/images/products/ban-phim-mofii-sweet.webp", 390000, 490000, 4.8m, 134, 980, "Bàn phím", 45),
            Product("Bàn phím JEDEL K500 giả cơ LED RGB cho gaming phổ thông", "ban-phim-jedel-k500-gia-co-led-rgb", "jedel", "ban-phim", "USB | LED RGB | Fullsize", "/images/products/ban-phim-jedel-k500.webp", 199000, 260000, 4.5m, 66, 710, "Gaming", 70),
            Product("Bàn phím KINGMASTER KM980 văn phòng phím êm chống nước", "ban-phim-kingmaster-km980-van-phong", "kingmaster", "ban-phim", "USB | Chống nước | Fullsize", "/images/products/ban-phim-kingmaster-km980.webp", 139000, null, 4.4m, 51, 620, "Văn phòng", 95),
            Product("Bàn phím MOFII Candy Bluetooth compact cho iPad laptop", "ban-phim-mofii-candy-bluetooth-compact", "mofii", "ban-phim", "Bluetooth | Compact | Multi-device", "/images/products/ban-phim-mofii-candy.webp", 520000, 650000, 4.7m, 88, 360, "Bluetooth", 22),
            Product("Bàn phím R8 1822 USB thiết kế mỏng cho phòng máy", "ban-phim-r8-1822-usb-thiet-ke-mong", "r8", "ban-phim", "USB | Slim | Fullsize", "/images/products/ban-phim-r8-1822.webp", 115000, 145000, null, 0, 180, "Giá tốt", 110),
            Product("Bàn phím M-PARD MK45 cơ mini 68 phím switch xanh", "ban-phim-m-pard-mk45-co-mini-68-phim", "m-pard", "ban-phim", "Mechanical | 68 keys | Blue switch", "/images/products/ban-phim-mpard-mk45.webp", 590000, 690000, 4.6m, 47, 140, "Cơ", 16),
            Product("Bàn phím JEDEL K11 wireless siêu mỏng kèm cover phím", "ban-phim-jedel-k11-wireless-sieu-mong", "jedel", "ban-phim", "Wireless | Slim | Cover", "/images/products/ban-phim-jedel-k11.webp", 240000, 290000, 4.5m, 39, 210, "Mỏng", 34),
            Product("Bàn phím KINGMASTER KM101 mini dùng cho POS và quầy thu ngân", "ban-phim-kingmaster-km101-mini-pos", "kingmaster", "ban-phim", "USB | Mini | POS", "/images/products/ban-phim-kingmaster-km101.webp", 175000, null, 4.2m, 18, 90, "POS", 25),
            Product("Bàn phím MOFII Retro round keycap phối màu trắng xanh", "ban-phim-mofii-retro-round-keycap", "mofii", "ban-phim", "Wireless | Round keycap | Retro", "/images/products/ban-phim-mofii-retro.webp", 610000, 720000, 4.9m, 102, 270, "Retro", 14),
            Product("Bàn phím R8 KB-189 đèn nền 7 màu chống tràn nước", "ban-phim-r8-kb-189-den-nen-7-mau", "r8", "ban-phim", "USB | 7-color backlight", "/images/products/ban-phim-r8-kb189.webp", 185000, 230000, 4.3m, 30, 260, "LED", 0, "out_of_stock"),

            Product("Chuột JEDEL W920 không dây 2.4G silent click tiết kiệm pin", "chuot-jedel-w920-khong-day-silent", "jedel", "chuot", "Wireless 2.4G | Silent | 1600DPI", "/images/products/chuot-jedel-w920.webp", 89000, 119000, 4.8m, 155, 1450, "Chuột", 140),
            Product("Chuột M-PARD M8 gaming RGB 7200DPI macro", "chuot-m-pard-m8-gaming-rgb-7200dpi", "m-pard", "chuot", "USB | RGB | 7200DPI", "/images/products/chuot-mpard-m8.webp", 190000, 240000, 4.7m, 92, 830, "Gaming", 48),
            Product("Chuột KINGMASTER KM200 văn phòng có dây bền bỉ", "chuot-kingmaster-km200-van-phong-co-day", "kingmaster", "chuot", "USB | 1200DPI | Office", "/images/products/chuot-kingmaster-km200.webp", 59000, null, 4.4m, 44, 980, "Giá tốt", 300),
            Product("Chuột MOFII Candy wireless màu pastel cho nữ văn phòng", "chuot-mofii-candy-wireless-pastel", "mofii", "chuot", "Wireless | Pastel | Silent", "/images/products/chuot-mofii-candy.webp", 210000, 260000, 4.6m, 58, 430, "Pastel", 36),
            Product("Chuột R8 1618 LED gaming giá tốt cho phòng net", "chuot-r8-1618-led-gaming", "r8", "chuot", "USB | LED | 2400DPI", "/images/products/chuot-r8-1618.webp", 99000, 139000, null, 0, 260, "Mới", 80),
            Product("Chuột JEDEL GM660 gaming công thái học DPI tuỳ chỉnh", "chuot-jedel-gm660-gaming-cong-thai-hoc", "jedel", "chuot", "USB | Ergonomic | Adjustable DPI", "/images/products/chuot-jedel-gm660.webp", 165000, 210000, 4.5m, 37, 310, "Ergonomic", 52),
            Product("Chuột M-PARD M20 wireless dual mode Bluetooth 2.4G", "chuot-m-pard-m20-dual-mode-bluetooth", "m-pard", "chuot", "Bluetooth | 2.4G | Rechargeable", "/images/products/chuot-mpard-m20.webp", 290000, 360000, 4.8m, 77, 205, "Dual mode", 20),
            Product("Chuột KINGMASTER KM500 silent click sạc lại qua Type-C", "chuot-kingmaster-km500-silent-type-c", "kingmaster", "chuot", "Wireless | Type-C | Silent", "/images/products/chuot-kingmaster-km500.webp", 155000, 190000, 4.5m, 28, 170, "Silent", 0, "out_of_stock"),
            Product("Chuột MOFII M3 mini wireless dành cho laptop di động", "chuot-mofii-m3-mini-wireless", "mofii", "chuot", "Wireless | Mini | Laptop", "/images/products/chuot-mofii-m3.webp", 180000, null, 4.4m, 26, 125, "Mini", 33),
            Product("Chuột R8 M168 USB thiết kế đối xứng dùng lâu không mỏi", "chuot-r8-m168-usb-doi-xung", "r8", "chuot", "USB | Ambidextrous | 1600DPI", "/images/products/chuot-r8-m168.webp", 69000, 89000, 4.2m, 19, 330, "Văn phòng", 150),

            Product("Bộ bàn phím chuột MOFII Sweet combo wireless màu pastel", "combo-ban-phim-chuot-mofii-sweet-wireless", "mofii", "combo", "Keyboard + Mouse | Wireless | Pastel", "/images/products/combo-mofii-sweet.webp", 590000, 720000, 4.8m, 84, 360, "Combo", 26),
            Product("Bộ bàn phím chuột KINGMASTER KM120 văn phòng bền bỉ", "combo-ban-phim-chuot-kingmaster-km120", "kingmaster", "combo", "Keyboard + Mouse | USB | Office", "/images/products/combo-kingmaster-km120.webp", 199000, 260000, 4.4m, 40, 480, "Văn phòng", 60),
            Product("Bộ bàn phím chuột JEDEL wireless silent cho laptop", "combo-ban-phim-chuot-jedel-wireless-silent", "jedel", "combo", "Keyboard + Mouse | Wireless | Silent", "/images/products/combo-jedel-wireless.webp", 320000, 390000, 4.6m, 55, 240, "Silent", 34),
            Product("Bộ bàn phím chuột R8 gaming LED RGB fullsize", "combo-ban-phim-chuot-r8-gaming-led-rgb", "r8", "combo", "Keyboard + Mouse | USB | RGB", "/images/products/combo-r8-gaming.webp", 290000, 350000, null, 0, 120, "Gaming", 18),
            Product("Bộ bàn phím chuột M-PARD game net kèm kê tay", "combo-ban-phim-chuot-m-pard-game-net", "m-pard", "combo", "Keyboard + Mouse | Gaming | Wrist rest", "/images/products/combo-mpard-game-net.webp", 430000, 520000, 4.5m, 26, 95, "Game net", 0, "out_of_stock"),

            Product("Lót chuột M-PARD Speed size 800x300 viền may chắc chắn", "lot-chuot-m-pard-speed-800x300", "m-pard", "lot-chuot", "800x300mm | Speed | Stitched edge", "/images/products/lot-chuot-mpard-speed.webp", 99000, 130000, 4.8m, 70, 620, "Lót chuột", 90),
            Product("Lót chuột JEDEL RGB bản lớn cho góc máy gaming", "lot-chuot-jedel-rgb-ban-lon", "jedel", "lot-chuot", "RGB | Large | USB Power", "/images/products/lot-chuot-jedel-rgb.webp", 220000, 280000, 4.6m, 44, 210, "RGB", 28),
            Product("Lót chuột KINGMASTER văn phòng chống trượt size M", "lot-chuot-kingmaster-van-phong-size-m", "kingmaster", "lot-chuot", "Size M | Anti-slip | Office", "/images/products/lot-chuot-kingmaster-m.webp", 45000, null, 4.3m, 20, 330, "Giá tốt", 150),
            Product("Lót chuột R8 control bề mặt nhám dành cho FPS", "lot-chuot-r8-control-fps", "r8", "lot-chuot", "Control | FPS | Anti-slip", "/images/products/lot-chuot-r8-control.webp", 79000, 99000, null, 0, 160, "FPS", 70),
            Product("Lót chuột MOFII pastel deskmat trang trí bàn làm việc", "lot-chuot-mofii-pastel-deskmat", "mofii", "lot-chuot", "Deskmat | Pastel | 700x300mm", "/images/products/lot-chuot-mofii-pastel.webp", 145000, 190000, 4.7m, 32, 140, "Pastel", 22),

            Product("KVM Switch MT-VIKI 2 port HDMI USB điều khiển 2 máy tính", "kvm-switch-mt-viki-2-port-hdmi-usb", "mt-viki", "hub-kvm", "KVM | 2 port | HDMI | USB", "/images/products/kvm-mt-viki-2-port-hdmi.webp", 690000, 790000, 4.7m, 52, 220, "KVM", 15),
            Product("KVM Switch MT-VIKI 4 port HDMI cho phòng điều khiển", "kvm-switch-mt-viki-4-port-hdmi", "mt-viki", "hub-kvm", "KVM | 4 port | HDMI", "/images/products/kvm-mt-viki-4-port-hdmi.webp", 1390000, 1590000, 4.6m, 31, 90, "Dự án", 8),
            Product("Hub USB 3.0 UNITEK 4 cổng vỏ nhôm tốc độ cao", "hub-usb-3-0-unitek-4-cong-vo-nhom", "unitek", "hub-kvm", "USB 3.0 Hub | 4 ports | Aluminum", "/images/products/hub-usb-unitek-4-port.webp", 320000, 390000, 4.8m, 96, 480, "Hub", 45),
            Product("Hub Type-C DTECH 8 in 1 HDMI LAN đọc thẻ nhớ", "hub-type-c-dtech-8-in-1-hdmi-lan", "dtech", "hub-kvm", "USB-C Hub | 8 in 1 | HDMI LAN", "/images/products/hub-type-c-dtech-8-in-1.webp", 750000, 890000, 4.5m, 43, 150, "8 in 1", 18),
            Product("KVM Switch HDMI KINGMASTER 2 máy 1 màn hình hỗ trợ 4K", "kvm-switch-hdmi-kingmaster-2-may-1-man-4k", "kingmaster", "hub-kvm", "KVM | 2 PC | 4K", "/images/products/kvm-kingmaster-2pc-4k.webp", 590000, 690000, 4.4m, 28, 105, "4K", 20),
            Product("Hub USB-C UNITEK 10Gbps 4 cổng cho MacBook và laptop", "hub-usb-c-unitek-10gbps-4-cong", "unitek", "hub-kvm", "USB-C Hub | 10Gbps | 4 ports", "/images/products/hub-usbc-unitek-10gbps.webp", 460000, 560000, 4.9m, 88, 310, "10Gbps", 30),
            Product("KVM VGA MT-VIKI 2 port kèm dây cho máy tính văn phòng", "kvm-vga-mt-viki-2-port-kem-day", "mt-viki", "hub-kvm", "KVM | VGA | 2 port", "/images/products/kvm-vga-mt-viki-2-port.webp", 430000, null, null, 0, 75, "VGA", 12),
            Product("Hub USB DTECH 7 cổng có nguồn phụ cho ổ cứng và máy in", "hub-usb-dtech-7-cong-co-nguon-phu", "dtech", "hub-kvm", "USB Hub | 7 ports | Power", "/images/products/hub-usb-dtech-7-port.webp", 390000, 450000, 4.3m, 21, 130, "Nguồn phụ", 22),
            Product("KVM DisplayPort MT-VIKI 2 port hỗ trợ 2K 144Hz", "kvm-displayport-mt-viki-2-port-2k-144hz", "mt-viki", "hub-kvm", "KVM | DisplayPort | 2K 144Hz", "/images/products/kvm-displayport-mt-viki.webp", 1850000, 2150000, 4.6m, 17, 42, "Cao cấp", 5),
            Product("Hub chuyển đổi KINGMASTER USB-C mini 5 in 1 cho laptop", "hub-chuyen-doi-kingmaster-usb-c-mini-5-in-1", "kingmaster", "hub-kvm", "USB-C Hub | 5 in 1 | Mini", "/images/products/hub-kingmaster-usbc-mini.webp", 399000, 499000, 4.5m, 34, 160, "Mini", 0, "out_of_stock")
        };

        Product Product(
            string name,
            string slug,
            string brandSlug,
            string categorySlug,
            string specs,
            string image,
            decimal price,
            decimal? originalPrice,
            decimal? rating,
            int reviewCount,
            int soldCount,
            string badge,
            int stock,
            string status = "active")
        {
            return new Product
            {
                Name = name,
                Slug = slug,
                BrandId = brands[brandSlug],
                CategoryId = categories[categorySlug],
                Specs = specs,
                Thumbnail = image,
                Description = $"{name}. Hàng phân phối bởi Huy Phát Electronics, hỗ trợ báo giá nhanh và VAT.",
                Price = price,
                OriginalPrice = originalPrice,
                Rating = rating,
                ReviewCount = reviewCount,
                SoldCount = soldCount,
                Badge = badge,
                Stock = stock,
                Status = status
            };
        }
    }
}
