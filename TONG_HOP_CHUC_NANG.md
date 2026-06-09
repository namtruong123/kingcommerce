# Tổng hợp chức năng hiện có

Cập nhật: 2026-06-05

Tài liệu này ghi lại các chức năng chính hiện đã có trong dự án Huy Phát Electronics, dùng để kiểm soát phạm vi sản phẩm và tránh làm trùng việc khi phát triển tiếp.

## 1. Public website

### Trang chủ

- Header desktop/mobile có logo, tìm kiếm, danh mục, giỏ hàng, tra cứu đơn.
- Banner/slider trang chủ, có tối ưu hiển thị mobile.
- Section danh mục nổi bật, thương hiệu, sản phẩm gợi ý, sản phẩm mới.
- Card sản phẩm hiển thị ảnh, thương hiệu, tên, giá, nhãn VAT/giao hàng/giá tốt.
- Link danh mục và thương hiệu đã được chuẩn hóa dần theo route public.
- Hỗ trợ giao diện responsive cho mobile và PC.

### Danh mục và sản phẩm

- Trang danh sách sản phẩm `/products`, `/san-pham`, danh mục động và thương hiệu.
- Bộ lọc theo danh mục, thương hiệu, giá, trạng thái, tiêu chí theo nhóm sản phẩm.
- Sort theo mới nhất, bán chạy, giá thấp/cao, đánh giá.
- Pagination và layout card sản phẩm.
- Trang chi tiết sản phẩm theo slug/id.
- Hiển thị gallery, thông số, mô tả, tổng quan, biến thể màu/kích thước.
- So sánh sản phẩm cùng nhóm.
- Landing page thương hiệu: UNITEK, Redragon, DTECH, KingMaster, M-Pard, MOFII, MT-VIKI.

### Tìm kiếm và đa ngôn ngữ

- Tìm kiếm sản phẩm theo tên, mã, thương hiệu, danh mục, thông số.
- Hỗ trợ tìm kiếm public và admin.
- Có log từ khóa khách tìm không ra kết quả để admin bổ sung dữ liệu.
- Có hệ thống đổi ngôn ngữ và tiền tệ ở public site.
- Một phần text giao diện đã được dịch; dữ liệu động sản phẩm/thông số cần tiếp tục chuẩn hóa dịch tốt hơn.

### Giỏ hàng, checkout và đơn hàng

- Giỏ hàng public.
- Checkout một trang.
- Thêm sản phẩm từ trang sản phẩm, landing page và một số luồng chat.
- Có phân biệt dần nguồn đơn: web, chat, AI, báo giá.
- Trang theo dõi đơn hàng.
- Có logic mã giảm giá, phí vận chuyển, VAT ở luồng checkout.

### Chat hỗ trợ và hotline

- Widget chat nổi public.
- Hotline/Zalo/Messenger/Tư vấn AI.
- Số hotline có logic xoay theo tuần và có thể cấu hình.
- Mobile chỉ hiển thị icon gọn hơn để tránh che giao diện.
- Chat AI có gợi ý sản phẩm và nút xem chi tiết/thêm vào luồng mua.

### Newsletter và popup

- Form đăng ký newsletter.
- Preference center cho khách chọn nhóm nội dung.
- Popup khuyến mãi public.
- Admin có khu vực cấu hình popup khuyến mãi.

## 2. Admin

### Dashboard và điều hướng

- Dashboard admin.
- Sidebar có kiểm tra quyền hiển thị menu.
- Font/giao diện admin đã được chỉnh nhẹ hơn, dùng tinh thần Montserrat và heading bớt thô.
- Các module admin hiện có:
  - Dashboard
  - Products
  - Orders
  - Categories
  - Brands
  - Inventory
  - Vouchers
  - Customers
  - Analytics
  - Audit logs
  - Notifications
  - Email
  - Settings
  - Staff
  - Roles
  - Permissions
  - Access control
  - Marketing
  - Chats
  - Banners
  - Quotations

### Quản lý sản phẩm

- Thêm, sửa, xóa mềm sản phẩm.
- Tự sinh slug và mã sản phẩm.
- Upload ảnh chính, gallery, ảnh biến thể, ảnh overview.
- Rich text editor cho thông số, mô tả, overview.
- Quản lý option/variant/SKU, màu sắc/kích thước, giá, tồn kho, ảnh biến thể.
- Template nhanh cho thông số và mô tả.
- Đăng hàng nhanh từ link website:
  - Lấy tên sản phẩm.
  - Lấy thông số.
  - Lấy mô tả.
  - Có checklist hiển thị đã có tên/thông số/mô tả.
  - Không có link vẫn đăng tay như bình thường.
- Chỉnh sửa nhanh trong danh sách:
  - Tên sản phẩm.
  - Mã sản phẩm.
  - SKU.
  - Giá bán.
  - Giá niêm yết.
  - Tồn kho.
  - Biến thể sản phẩm.
- Báo điểm chất lượng dữ liệu sản phẩm.
- Lọc sản phẩm lỗi dữ liệu.
- Gợi ý danh mục tự động theo tên/thông số.
- Chuẩn hóa product code, slug, category, brand, thông số.

### Import/export Excel sản phẩm

- Export Excel danh sách sản phẩm.
- Cho phép chọn sản phẩm trước khi export.
- Cho phép chọn cột trước khi tải file.
- Có preset chọn nhanh:
  - Cơ bản.
  - Giá & kho.
  - Nội dung.
  - Phân loại.
- Giá trong file Excel được format số sạch, không còn decimal dài.
- Tải template Excel theo loại:
  - Full.
  - Price-stock.
  - Content.
- Import Excel có bước preview/dry-run trước khi ghi database.
- Import chỉ ghi đúng các cột có trong file, hạn chế ghi đè dữ liệu không chỉnh.
- Validate dữ liệu trước khi import:
  - ProductCode.
  - Giá.
  - Tồn kho.
  - Danh mục.
  - Thương hiệu.
  - Trạng thái.
  - Variant/Option JSON.
- Preview import hiển thị:
  - Tổng dòng.
  - Dòng hợp lệ.
  - Tạo mới.
  - Cập nhật.
  - Dòng lỗi.
  - Tên file đang preview.
  - Dòng nào lỗi và lỗi gì.

### Danh mục, thương hiệu, banner

- Quản lý danh mục.
- Quản lý thương hiệu.
- Quản lý banner.
- Chuẩn hóa một số danh mục dễ nhầm, ví dụ bàn phím dual mode gộp về nhóm bàn phím/chuột.
- Header public và menu danh mục đã được tinh chỉnh nhiều lần để link đúng hơn.

### Báo giá

- Module quản lý báo giá admin.
- Tạo báo giá nhiều sản phẩm.
- Có trạng thái báo giá.
- Có link báo giá online cho khách xem.
- Có hướng chuyển báo giá thành đơn hàng.
- UI báo giá cần tiếp tục hoàn thiện để sale thao tác nhanh hơn.

### Email marketing

- Module quản lý Mail & Newsletter.
- Quản lý subscriber.
- Quản lý template.
- Quản lý campaign.
- Queue gửi email.
- Automation cơ bản.
- SMTP settings.
- Tracking mở/click.
- Preview mail.
- Template mặc định có logo Huy Phát.
- Có format khuyến mãi.
- Font email đã hướng Montserrat Việt hóa và heading bớt đậm.

### Analytics và báo cáo

- Dashboard analytics admin.
- Có các nhóm số liệu vận hành, doanh thu, đơn hàng, sản phẩm, khách hàng.
- Có hướng export báo cáo.
- Cần tiếp tục bổ sung report builder và scheduled report.

### Audit log

- Module Nhật ký thao tác.
- Ghi nhận nhiều thao tác nhạy cảm:
  - Import/export sản phẩm.
  - Sửa/xóa dữ liệu.
  - Tải template.
  - Thao tác admin quan trọng.
- Có hướng lọc theo user, module, hành động, thời gian.

### Phân quyền

- JWT authentication.
- Tách login admin và khách hàng.
- Role/permission backend.
- Các role chính:
  - admin
  - sale
  - kho
  - marketing
  - content
  - viewer
- Permission theo module/hành động.
- Frontend ẩn nút theo quyền.
- Backend kiểm tra quyền ở nhiều endpoint admin.
- Sale/kho/viewer được giới hạn thao tác theo vai trò.

## 3. Backend/API chính

### Product APIs

- Public product listing.
- Product detail theo slug/id.
- Featured products.
- Homepage products.
- Admin product CRUD.
- Admin product search.
- Product quality report.
- Product normalize.
- Product import/export Excel.
- Product import from URL.
- Product quick edit.
- Product bulk update.

### Order/checkout APIs

- Quản lý đơn hàng.
- Cập nhật trạng thái đơn.
- Cập nhật thanh toán.
- Xem chi tiết đơn.
- Xóa đơn theo quyền.

### Admin APIs khác

- Categories.
- Brands.
- Banners.
- Customers.
- Inventory.
- News.
- Quotations.
- Analytics.
- Audit logs.
- Email marketing.
- Access control.
- Roles/permissions/users.

## 4. Hạ tầng frontend

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- Zustand state management.
- API client có interceptor.
- Dynamic CKEditor trong admin.
- Responsive layout public/admin.
- Build production đã chạy được.
- Type-check frontend đã chạy được.

## 5. Những điểm đã cải thiện gần đây

- Nâng giao diện landing page, đặc biệt landing page UNITEK.
- Tối ưu mobile public: header, banner, chat icons, card sản phẩm.
- Tối ưu PC: header, link, layout section.
- Chuẩn hóa card sản phẩm home/landing/category.
- Sửa lỗi giỏ hàng từ chat/checkout không đúng sản phẩm.
- Nâng chat AI gợi ý sản phẩm.
- Cải thiện hotline/Zalo/Messenger nổi.
- Cải thiện giao diện giỏ hàng.
- Cải thiện giao diện admin sản phẩm.
- Cải thiện import/export Excel.
- Cải thiện đăng hàng nhanh từ URL.

## 6. Ghi chú trạng thái

- Dự án đã có nhiều module vận hành thật, không còn là demo đơn giản.
- Phần cần ưu tiên tiếp theo không phải thêm module mới thật lớn, mà là chuẩn hóa dữ liệu, kiểm thử luồng đặt hàng, tăng độ ổn định import/export và hoàn thiện quyền/backend.
- Các chức năng liên quan dữ liệu sản phẩm cần được giữ làm trung tâm vì ảnh hưởng trực tiếp đến tìm kiếm, danh mục, landing page, so sánh, chat AI và checkout.
