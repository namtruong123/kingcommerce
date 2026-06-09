# 📚 Backend Summary - KingCommerce API

## 🏗️ Architecture Overview

**API Base URL:** `http://localhost:5171/api`  
**Database:** MySQL (Entity Framework Core)  
**Authentication:** JWT Token-based  
**API Versioning:** URL segment versioning (v1.0)  
**Authorization:** Role-based with `[Authorize]` attribute

---

## 📊 Database Structure - Products

### Entity Relationships
```
Product (Sản phẩm)
├── Category (Danh mục) - One-to-Many
├── Brand (Thương hiệu) - One-to-Many
├── ProductImages (Hình ảnh) - One-to-Many
├── ProductVariants (Biến thể) - One-to-Many
└── ProductAttributeValues (Giá trị thuộc tính) - One-to-Many
```

### Main Entities

#### 1. **Product** (Sản phẩm)
**File:** `KingCommerce.API/Entities/Product.cs`

```csharp
public class Product : BaseEntity
{
    public string Name { get; set; }                    // Tên sản phẩm
    public string Slug { get; set; }                    // URL slug
    public decimal Price { get; set; }                  // Giá hiện tại
    public decimal? OriginalPrice { get; set; }         // Giá gốc (để tính % giảm)
    public string Specs { get; set; }                   // Thông số kỹ thuật (max 500 ký tự)
    public decimal? Rating { get; set; }                // Đánh giá (0-5)
    public int ReviewCount { get; set; }                // Số lượt đánh giá
    public int SoldCount { get; set; }                  // Số lượng đã bán
    public string Badge { get; set; }                   // Huy hiệu (Hot, Sale, New)
    public string Status { get; set; }                  // Trạng thái (active/inactive)
    public int Stock { get; set; }                      // Tồn kho
    public byte[] RowVersion { get; set; }              // Optimistic concurrency control
    public string Thumbnail { get; set; }               // Hình đại diện
    public string Description { get; set; }             // Mô tả chi tiết
    public Guid CategoryId { get; set; }                // ID danh mục
    public Category Category { get; set; }              // Navigation
    public Guid BrandId { get; set; }                   // ID thương hiệu
    public Brand Brand { get; set; }                    // Navigation
    public ICollection<ProductImage> ProductImages { get; set; }       // Thư viện hình ảnh
    public ICollection<ProductVariant> ProductVariants { get; set; }   // Biến thể sản phẩm
    public ICollection<ProductAttributeValue> ProductAttributeValues { get; set; }
}
```

#### 2. **ProductImage** (Hình ảnh sản phẩm)
**File:** `KingCommerce.API/Entities/ProductImage.cs`

```csharp
public class ProductImage : BaseEntity
{
    public string ImageUrl { get; set; }    // URL hình ảnh
    public bool IsMain { get; set; }        // Hình ảnh chính hay không
    public Guid ProductId { get; set; }     // Tham chiếu đến Product
    public Product Product { get; set; }
}
```

#### 3. **ProductVariant** (Biến thể sản phẩm)
**File:** `KingCommerce.API/Entities/ProductVariant.cs`

```csharp
public class ProductVariant : BaseEntity
{
    public string Name { get; set; }        // Tên biến thể (VD: "Màu đen 16GB")
    public string SKU { get; set; }         // Stock Keeping Unit
    public decimal Price { get; set; }      // Giá biến thể
    public int Stock { get; set; }          // Tồn kho biến thể
    public Guid ProductId { get; set; }     // Tham chiếu đến Product
    public Product Product { get; set; }
}
```

---

## 🛠️ API Endpoints - Product Management

### 📌 Public Product Endpoints

#### 1. **Get All Products**
```http
GET /api/products
```
**Query Parameters:**
- `page`: Số trang (mặc định: 1)
- `pageSize`: Số sản phẩm trên trang (mặc định: 12)
- `search`: Từ khóa tìm kiếm
- `categoryId`: Lọc theo danh mục
- `brandId`: Lọc theo thương hiệu
- `minPrice`, `maxPrice`: Lọc theo giá
- `minRating`: Lọc theo đánh giá tối thiểu
- `sortBy`: `newest`, `price-asc`, `price-desc`, `rating`, `popularity`

**Response:**
```json
{
  "data": [
    {
      "id": "08deb19a-afcb-4138-8429-bc71329af8ad",
      "name": "Bàn phím cơ gaming RGB",
      "slug": "ban-phim-co-gaming-rgb",
      "brand": "KingMaster",
      "brandId": "...",
      "category": "Bàn phím",
      "categoryId": "...",
      "price": 1299000,
      "originalPrice": 1599000,
      "discountPercent": 19,
      "isSale": true,
      "rating": 4.5,
      "reviewCount": 250,
      "soldCount": 1500,
      "stock": 45,
      "badge": "Hot",
      "thumbnail": "/uploads/products/...",
      "galleryImages": ["/uploads/products/...", "..."]
    }
  ],
  "totalCount": 150,
  "pageCount": 13,
  "pageNumber": 1,
  "pageSize": 12
}
```

#### 2. **Get Product By ID** ✅ (Mới thêm)
```http
GET /api/products/{id:guid}
```
**Example:** `GET /api/products/08deb19a-afcb-4138-8429-bc71329af8ad`

**Response:**
```json
{
  "data": {
    "id": "08deb19a-afcb-4138-8429-bc71329af8ad",
    "name": "Bàn phím cơ gaming RGB",
    "price": 1299000,
    "galleryImages": ["..."],
    "stock": 45
  }
}
```

#### 3. **Get Product By Slug**
```http
GET /api/products/{slug}
```
**Example:** `GET /api/products/ban-phim-co-gaming-rgb`

#### 4. **Featured Products**
```http
GET /api/products/featured?limit=8
```

#### 5. **Homepage Products**
```http
GET /api/products/homepage
```

---

### 🔐 Admin Product Endpoints (Require Authorization)

#### 1. **Create Product** (Thêm sản phẩm) ⭐
```http
POST /api/admin/products
Authorization: Bearer {token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Bàn phím cơ gaming RGB",
  "slug": "ban-phim-co-gaming-rgb",
  "price": 1299000,
  "originalPrice": 1599000,
  "specs": "Cherry MX Red | 104 keys | USB Type-C",
  "rating": 4.5,
  "reviewCount": 250,
  "soldCount": 1500,
  "badge": "Hot",
  "stock": 45,
  "status": "active",
  "description": "Bàn phím cơ cao cấp với đèn RGB...",
  "categoryId": "category-uuid-here",
  "brandId": "brand-uuid-here",
  "image": "/uploads/products/main-image.jpg",
  "galleryImages": [
    "/uploads/products/img1.jpg",
    "/uploads/products/img2.jpg",
    "/uploads/products/img3.jpg"
  ]
}
```

**Response:** `201 Created`
```json
{
  "id": "08deb19a-afcb-4138-8429-bc71329af8ad",
  "name": "Bàn phím cơ gaming RGB",
  ...
}
```

**DTO Used:** `ProductUpsertDto` (defined in AdminProductsController but needs separate file)
- Ghi chú: Hiện tại DTO này được định nghĩa trực tiếp trong controller, nên chưa có file riêng

#### 2. **Update Product** (Sửa sản phẩm)
```http
PUT /api/admin/products/{id:guid}
Authorization: Bearer {token}
```

**Request Body:** Giống như Create (ProductUpsertDto)

**Logic:**
- Cập nhật thông tin sản phẩm
- Tự động xóa và tạo lại ProductImages
- Cập nhật timestamp `UpdatedAt`
- Sử dụng RowVersion để optimistic concurrency control

#### 3. **Delete Product** (Xóa sản phẩm)
```http
DELETE /api/admin/products/{id:guid}
Authorization: Bearer {token}
```

**Logic:**
- Soft delete: Đặt `IsDeleted = true`
- Không xóa vật lý khỏi database
- Cập nhật timestamp `UpdatedAt`

#### 4. **Get All Products (Admin)**
```http
GET /api/admin/products
Authorization: Bearer {token}
```

#### 5. **Get Product By ID (Admin)**
```http
GET /api/admin/products/{id:guid}
Authorization: Bearer {token}
```

---

### 📤 Image Upload Endpoint

#### Upload Product Images
```http
POST /api/admin/uploads/{folder}
Authorization: Bearer {token}
Content-Type: multipart/form-data
```

**Parameters:**
- `folder`: `products`, `brands`, hoặc `banners`
- `file`: File ảnh

**Allowed Extensions:** `.jpg`, `.jpeg`, `.png`, `.webp`, `.svg`  
**Max File Size:** 10MB  
**Upload Path:** `frontend/public/uploads/{folder}/`

**Response:**
```json
{
  "url": "/uploads/products/a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6.jpg"
}
```

---

## 💾 DTOs (Data Transfer Objects)

### 1. **CreateProductDto**
**File:** `DTOs/Product/CreateProductDto.cs`
```csharp
public class CreateProductDto
{
    public string Name { get; set; }
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public string Specs { get; set; }
    public decimal? Rating { get; set; }
    public int ReviewCount { get; set; }
    public int SoldCount { get; set; }
    public string Badge { get; set; }
    public string Status { get; set; } = "active";
    public int Stock { get; set; }
    public string Thumbnail { get; set; }
    public string Description { get; set; }
    public Guid CategoryId { get; set; }
    public Guid BrandId { get; set; }
}
```

### 2. **ProductResponseDto**
**File:** `DTOs/Product/ProductResponseDto.cs`
```csharp
public class ProductResponseDto
{
    public Guid Id { get; set; }
    public string Name { get; set; }
    public string Slug { get; set; }
    public string Brand { get; set; }
    public string BrandSlug { get; set; }
    public Guid BrandId { get; set; }
    public string Category { get; set; }
    public string CategorySlug { get; set; }
    public Guid CategoryId { get; set; }
    public string Specs { get; set; }
    public string Description { get; set; }
    public string Image { get; set; }
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public decimal? Rating { get; set; }
    public int ReviewCount { get; set; }
    public int SoldCount { get; set; }
    public string Badge { get; set; }
    public bool IsSale { get; set; }
    public int DiscountPercent { get; set; }
    public int Stock { get; set; }
    public string Status { get; set; }
    public string Thumbnail { get; set; }
    public List<string> GalleryImages { get; set; }
}
```

### 3. **ProductUpsertDto** ⚠️ (Không có file riêng)
**File:** Cần tạo - `DTOs/Product/ProductUpsertDto.cs`

Hiện được sử dụng trong `AdminProductsController` nhưng chưa có file riêng. Nên tạo file:
```csharp
namespace KingCommerce.API.DTOs.Product;

public class ProductUpsertDto
{
    public string Name { get; set; } = string.Empty;
    public string? Slug { get; set; }
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public string Specs { get; set; } = string.Empty;
    public decimal? Rating { get; set; }
    public int ReviewCount { get; set; }
    public int SoldCount { get; set; }
    public string Badge { get; set; } = string.Empty;
    public string Status { get; set; } = "active";
    public int Stock { get; set; }
    public string Image { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public Guid BrandId { get; set; }
    public List<string> GalleryImages { get; set; } = new();
}
```

---

## 🔧 Services & Repositories

### ProductService
**File:** `Services/ProductService.cs`

**Methods:**
```csharp
public interface IProductService
{
    Task<List<ProductResponseDto>> GetAllAsync();
    Task<ProductResponseDto?> GetByIdAsync(Guid id);          // ✅ Mới thêm
    Task<ProductResponseDto> CreateAsync(CreateProductDto dto);
    Task<PagedResult<ProductResponseDto>> SearchAsync(ProductQueryParams query);
    Task<List<ProductResponseDto>> GetFeaturedAsync(int limit);
    Task<ProductResponseDto?> GetBySlugAsync(string slug);
    Task<HomepageProductsDto> GetHomepageAsync();
}
```

### ProductRepository
**File:** `Repositories/ProductRepository.cs`

**Methods:**
```csharp
public interface IProductRepository
{
    Task<List<Product>> GetAllAsync();
    Task<Product?> GetByIdAsync(Guid id);
    Task<Product?> GetBySlugAsync(string slug);
    Task<Product> CreateAsync(Product product);
    Task<Product> UpdateAsync(Product product);
    Task<PagedResult<Product>> SearchAsync(ProductQueryParams query);
    Task<List<Product>> GetFeaturedAsync(int limit);
}
```

---

## 🔍 Controllers

### **AdminProductsController**
**File:** `Controllers/AdminProductsController.cs`  
**Route:** `api/admin/products`  
**Authorization:** Yêu cầu Bearer Token

**Endpoints:**
- `GET` - Get all products
- `GET {id:guid}` - Get by ID
- `POST` - Create product (Thêm sản phẩm)
- `PUT {id:guid}` - Update product (Sửa sản phẩm)
- `DELETE {id:guid}` - Delete product (Xóa sản phẩm)

**Key Features:**
- Auto-generate slug từ product name
- Quản lý ProductImages collection
- Soft delete (IsDeleted flag)
- Timestamp tracking (CreatedAt, UpdatedAt)

### **ProductsController**
**File:** `Controllers/ProductsController.cs`  
**Route:** `api/products`  
**Authorization:** Public

**Endpoints:**
- `GET` - Get products with pagination & filters
- `GET featured` - Get featured products
- `GET homepage` - Get homepage products
- `GET {id:guid}` - Get by ID (Mới thêm)
- `GET {slug}` - Get by slug

### **AdminUploadController**
**File:** `Controllers/AdminUploadController.cs`  
**Route:** `api/admin/uploads`  
**Authorization:** Yêu cầu Bearer Token

**Endpoints:**
- `POST {folder}` - Upload image

---

## 🎯 Product Addition Flow (Thêm sản phẩm)

### Frontend (Next.js)
1. User điền form thêm sản phẩm
2. Upload ảnh: `POST /api/admin/uploads/products`
3. Nhận URL ảnh từ response
4. Gửi form dữ liệu: `POST /api/admin/products`

### Backend Processing
```
POST /api/admin/products
  ↓
AdminProductsController.Create()
  ↓
Validate ProductUpsertDto
  ↓
Create Product Entity
  - Auto-generate slug (SlugHelper.Create)
  - Set timestamps
  ↓
Create ProductImage entries
  - First image: IsMain = true
  ↓
DbContext.SaveChangesAsync()
  ↓
Return ProductResponseDto (201 Created)
```

### Dữ liệu lưu vào Database
**Products Table:**
- id, name, slug, price, originalPrice, specs, rating, reviewCount, soldCount
- badge, status, stock, thumbnail, description
- categoryId, brandId, isDeleted, createdAt, updatedAt, rowVersion

**ProductImages Table:**
- id, productId, imageUrl, isMain, createdAt, updatedAt

---

## 📋 Query Parameters for Product Search

**ProductQueryParams:**
```csharp
public class ProductQueryParams
{
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 12;
    public string? SearchTerm { get; set; }
    public string? CategoryId { get; set; }
    public string? BrandId { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public decimal? MinRating { get; set; }
    public string SortBy { get; set; } = "newest"; // newest, price-asc, price-desc, rating
}
```

---

## 🔐 Authentication & Authorization

### JWT Token
- Stored in: `localStorage.accessToken` (Frontend)
- Sent via: `Authorization: Bearer {token}` header
- Token Refresh: `POST /api/auth/refresh-token`

### Interceptor Logic
```csharp
// Request Interceptor (Program.cs)
apiClient.interceptors.request.use(
  config => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }
)

// Response Interceptor
- 401 Unauthorized → Auto refresh token
- 403 Forbidden → Access denied
```

---

## ⚠️ Điểm cần lưu ý

1. **ProductUpsertDto**
   - Hiện được sử dụng nhưng không có file riêng
   - Cần tạo file: `DTOs/Product/ProductUpsertDto.cs`

2. **Optimistic Concurrency Control**
   - Sử dụng `RowVersion` ([Timestamp])
   - Ngăn chặn race conditions khi update

3. **Soft Delete**
   - Products không bị xóa vật lý
   - Sử dụng flag `IsDeleted` (BaseEntity)

4. **Slug Auto-generation**
   - Sử dụng `SlugHelper.Create()`
   - Nếu user không cung cấp slug, tự động tạo từ product name

5. **Gallery Images**
   - Ảnh đầu tiên luôn là main image (IsMain = true)
   - Sắp xếp theo: IsMain DESC, then CreatedAt ASC

---

## 📚 Related Entities

- **Category** - Danh mục sản phẩm
- **Brand** - Thương hiệu/Nhà cung cấp
- **ProductVariant** - Biến thể sản phẩm (màu, kích cỡ, etc)
- **ProductAttributeValue** - Giá trị thuộc tính
- **BaseEntity** - Lớp cơ sở (Id, IsDeleted, CreatedAt, UpdatedAt)

---

**Last Updated:** May 14, 2026  
**Status:** In Development ✅
