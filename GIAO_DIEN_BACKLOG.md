# Backlog giao diện và trải nghiệm

Cập nhật: 2026-06-06

Tài liệu này dùng để theo dõi các phần giao diện cần chăm tiếp cho public site, trang sản phẩm và admin. Thứ tự ưu tiên đặt theo tác động trực tiếp đến việc khách tìm đúng sản phẩm, click đúng link và hoàn tất đặt hàng.

## Nguyên tắc triển khai

- Làm theo phase nhỏ, mỗi phase đều build frontend/backend và test luồng chính.
- Ưu tiên component dùng chung trước khi sửa từng trang riêng lẻ.
- Không đổi dữ liệu hoặc route lớn nếu chưa có migration/redirect rõ ràng.
- Các thay đổi public site phải kiểm tra cả mobile và PC.
- Admin phải rõ loading, rõ lỗi, có quyền và audit log cho thao tác nhạy cảm.

## Phase 1: Chuẩn giao diện nền

Trạng thái: đang triển khai.

- Chuẩn hóa card sản phẩm dùng chung giữa home, category, related products.
- Header desktop có active state rõ hơn.
- Footer mobile gọn hơn, tránh kéo dài và tránh che nội dung khi có chat nổi.
- CSS global có nền cho pagination, filter dropdown, card sản phẩm và font weight nhẹ hơn.
- Giữ Montserrat làm font chính, heading dùng bold nhẹ thay vì quá đậm.

Tiêu chí hoàn thành:

- Card sản phẩm không lệch chiều cao quá nhiều.
- Ảnh sản phẩm rõ, không bị nền xám thô.
- Header biết trang/danh mục đang active.
- Footer mobile không đẩy nội dung quá dài.

## Phase 2: Public site

- Trang chủ mobile gọn hơn, section không quá dài.
- Banner PC/mobile tách riêng theo cấu hình admin.
- Pagination đẹp và click chuẩn ở home/category/search.
- Bộ lọc dropdown dễ click, không bị khuất.
- Link landing page theo thương hiệu gắn hợp lý ở nav, footer, brand card và product brand.
- Chuẩn hóa route category/brand để không lẫn sản phẩm sai danh mục.

## Phase 3: Trang sản phẩm

- Gallery ảnh lớn, rõ, có swipe mobile.
- Tổng quan không mất ảnh, fallback ảnh đúng khi HTML cũ lỗi.
- Mô tả/thông số dịch được theo ngôn ngữ đang chọn.
- So sánh sản phẩm cùng loại dựa trên danh mục, brand và thông số chính.
- CTA mua hàng nổi bật trên mobile.
- Biến thể màu/kích thước đổi ảnh đúng logic.

## Phase 4: Admin

- Bảng dữ liệu có filter, sort, export và bulk action thống nhất.
- Form dài chia tab rõ ràng: thông tin, giá/kho, ảnh, thông số, mô tả, biến thể, SEO.
- Trạng thái loading/error cụ thể theo module, không báo lỗi chung chung.
- Audit log xem theo user, module, thời gian, IP.
- Import/export Excel có hướng dẫn trực quan, mapping cột, rollback và lịch sử import.

## Thứ tự ưu tiên tổng thể

1. Chuẩn hóa dữ liệu sản phẩm.
2. Tìm kiếm thông minh và log từ khóa không có kết quả.
3. Chuẩn hóa danh mục, filter, route link.
4. Hoàn thiện giỏ hàng/chat/checkout theo một chuẩn dữ liệu.
5. Hoàn thiện import/export Excel với mapping, rollback và lịch sử import.
6. Báo giá PDF/link online.
7. CRM khách hàng.
8. Chat AI bán hàng nâng cao.
9. Marketing automation.
10. PWA, SEO nâng cao, analytics và bảo mật sâu.
