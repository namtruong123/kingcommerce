# Roadmap cần phát triển tiếp

Cập nhật: 2026-06-05

Tài liệu này dùng để xác định những phần nên phát triển tiếp cho Huy Phát Electronics. Thứ tự ưu tiên đặt theo tác động thực tế đến việc khách tìm đúng sản phẩm, đặt được hàng, sale xử lý nhanh và admin vận hành ít lỗi.

## Nguyên tắc ưu tiên

- Ưu tiên dữ liệu sản phẩm, tìm kiếm, giỏ hàng và checkout trước các module lớn hơn.
- Mọi chức năng import/export, sửa dữ liệu hàng loạt phải có preview, validate, log và phân quyền.
- Public site phải nhanh, gọn, dễ click trên mobile và PC.
- Admin phải thao tác nhanh, rõ lỗi, có log, có quyền theo vai trò.
- Chức năng nào ảnh hưởng doanh thu trực tiếp được ưu tiên trước chức năng trang trí.

## Phase 1: Ổn định lõi bán hàng

### 1. Chuẩn hóa dữ liệu sản phẩm toàn hệ thống

Mục tiêu: dữ liệu sản phẩm đủ sạch để tìm kiếm, lọc, so sánh, landing page, chat AI và checkout hoạt động chính xác.

Việc cần làm tiếp:

- Chuẩn hóa hoàn toàn `ProductCode`, `SKU`, `Slug`, `CategorySlug`, `BrandSlug`.
- Tách thông số sản phẩm thành key/value rõ ràng, không phụ thuộc HTML.
- Chuẩn hóa mô tả thành nhóm:
  - Mô tả sản phẩm.
  - Tính năng sản phẩm.
  - Ghi chú.
- Hoàn thiện quality score theo tiêu chí:
  - Có ảnh chính.
  - Có gallery.
  - Có thông số.
  - Có mô tả.
  - Có biến thể hợp lệ.
  - Đúng danh mục.
  - Đúng thương hiệu.
- Admin lọc nhanh:
  - Thiếu ảnh.
  - Thiếu thông số.
  - Thiếu mô tả.
  - Sai danh mục nghi ngờ.
  - Variant thiếu SKU/giá/kho.
- Công cụ sửa nhanh dữ liệu lỗi ngay trong danh sách.

Tiêu chí hoàn thành:

- Không còn sản phẩm active thiếu ảnh chính.
- Không còn sản phẩm active thiếu mã sản phẩm.
- Thông số hiển thị sạch ở home, category, landing page, product detail, compare và chat AI.
- Sản phẩm sai danh mục rõ ràng được phát hiện và có gợi ý sửa.

### 2. Tìm kiếm sản phẩm thông minh hơn

Mục tiêu: khách nhập mã, tên, thương hiệu, thông số hoặc gõ sai dấu vẫn tìm được sản phẩm phù hợp.

Việc cần làm tiếp:

- Tìm theo:
  - ProductCode.
  - SKU.
  - Tên sản phẩm.
  - Thương hiệu.
  - Danh mục.
  - Thông số key/value.
  - Mô tả ngắn.
- Chuẩn hóa tìm kiếm không dấu, sai dấu, sai khoảng trắng, thiếu dấu gạch.
- Bổ sung alias phổ biến:
  - hub hdmi lan usb-a
  - cáp type c hdmi
  - bàn phím bluetooth
  - chuột không dây
  - displayport 8k
- Gợi ý sản phẩm gần đúng khi không có kết quả.
- Log từ khóa không có kết quả kèm số lần tìm.
- Admin thêm alias/từ khóa liên quan cho sản phẩm hoặc danh mục.
- Tách search public và search admin:
  - Public chỉ ưu tiên sản phẩm active/còn hàng.
  - Admin tìm được cả hidden/out of stock.

Tiêu chí hoàn thành:

- Tìm `hub hdmi lan usb-a` ra đúng nhóm hub có HDMI/LAN/USB-A.
- Tìm mã có hoặc không có dấu gạch vẫn ra đúng sản phẩm.
- Không có kết quả thì hiện gợi ý từ khóa hoặc sản phẩm gần đúng.
- Admin xem được danh sách từ khóa khách tìm không ra kết quả.

### 3. Chuẩn hóa danh mục, filter và route link

Mục tiêu: click danh mục ở mọi vị trí đều ra đúng nhóm sản phẩm, không lẫn sản phẩm không liên quan.

Việc cần làm tiếp:

- Tạo mapping danh mục cha/con chuẩn.
- Chuẩn hóa alias danh mục:
  - Bàn phím dual mode thuộc bàn phím/chuột.
  - Hub, dock, bộ chuyển đổi tách khỏi cáp thuần.
  - Cáp HDMI/DisplayPort/Type-C/USB/LAN thuộc nhóm cáp.
- Bộ lọc theo nhóm:
  - Cáp: chuẩn cổng, độ dài, độ phân giải, chất liệu.
  - Hub/dock: cổng vào, cổng ra, LAN, HDMI, USB-A, USB-C, PD.
  - Bàn phím/chuột: kết nối, layout, switch, DPI, pin.
  - Âm thanh: loại loa, công suất, kết nối.
- Chuẩn hóa helper tạo link danh mục/thương hiệu.
- Kiểm tra header, sidebar, home, landing page đều dùng cùng route helper.

Tiêu chí hoàn thành:

- Không còn chuột/bàn phím lẫn vào danh mục cáp.
- Không còn hub lẫn vào cáp nếu không phù hợp.
- Bộ lọc click được đầy đủ, không bị che hoặc mất tương tác.
- Link danh mục thống nhất trên toàn public site.

### 4. Chuẩn hóa giỏ hàng, chat AI và checkout

Mục tiêu: sản phẩm thêm từ web, chat AI, landing page hoặc mua ngay luôn đúng sản phẩm, đúng biến thể, đúng nguồn đơn.

Việc cần làm tiếp:

- Dùng một chuẩn `CartItem` duy nhất cho toàn hệ thống.
- Mỗi item phải có:
  - productId.
  - variantId/SKU nếu có phân loại.
  - productCode.
  - name.
  - image.
  - price.
  - quantity.
  - source.
- Đồng bộ cart giữa:
  - Trang sản phẩm.
  - Trang danh mục.
  - Landing page.
  - Chat AI.
  - Chat nhân viên.
  - Checkout.
- Nếu sản phẩm có biến thể thì bắt buộc chọn biến thể trước khi thêm giỏ.
- Kiểm tra tồn kho trước khi xác nhận đơn.
- Lưu đơn nháp khi khách nhập dở checkout.
- Checkout mobile một trang, trường địa chỉ dễ nhập.
- Tự nhận diện tỉnh/quận/phường và phí vận chuyển.
- Tách rõ nguồn đơn:
  - web.
  - product page.
  - landing page.
  - chat nhân viên.
  - chat AI.
  - báo giá.
  - mua ngay.

Tiêu chí hoàn thành:

- Thêm từ chat AI sang checkout đúng sản phẩm đã chọn.
- Refresh checkout không mất thông tin đang nhập.
- Đơn tạo ra có nguồn đơn rõ trong admin.
- Hết hàng thì cảnh báo trước khi xác nhận.

### 5. Hoàn thiện import/export Excel sản phẩm

Mục tiêu: admin thao tác dữ liệu số lượng lớn nhanh, ít lỗi, có thể kiểm soát trước khi ghi database.

Đã có:

- Export chọn sản phẩm.
- Export chọn cột.
- Preset cột: Cơ bản, Giá & kho, Nội dung, Phân loại.
- Template Excel: full, price-stock, content.
- Import preview/dry-run.
- Validate trước khi ghi.
- Hiển thị dòng lỗi.
- Format giá không bị decimal dài.
- Import chỉ ghi đúng cột có trong file.

Việc cần làm tiếp:

- Mapping cột linh hoạt trực tiếp trên UI trước khi import.
- Cho admin chọn chế độ import:
  - Chỉ tạo mới.
  - Chỉ cập nhật.
  - Tạo mới + cập nhật.
  - Chỉ cập nhật cột có dữ liệu.
- Rollback import theo batch.
- Lưu lịch sử import:
  - File.
  - Người import.
  - Thời gian.
  - Số dòng tạo mới/cập nhật/lỗi.
  - Dữ liệu trước/sau với giá và tồn kho.
- Export theo bộ lọc hiện tại, không chỉ theo selected ids.
- Template riêng cho:
  - Cập nhật giá.
  - Cập nhật tồn kho.
  - Cập nhật mô tả.
  - Cập nhật ảnh.
  - Cập nhật variant.
- Cho tải file lỗi sau preview để sửa nhanh.

Tiêu chí hoàn thành:

- Import sai dữ liệu không ghi vào database.
- Admin biết dòng nào lỗi, cột nào lỗi và cách sửa.
- Có thể xem lại lịch sử import.
- Có thể rollback một batch import quan trọng.

## Phase 2: Tăng doanh thu và hiệu quả sale

### 6. Báo giá chuyên nghiệp

Mục tiêu: sale tạo báo giá nhanh cho đại lý, dự án, doanh nghiệp.

Việc cần làm tiếp:

- Giao diện tạo báo giá nhanh dưới 2 phút.
- Thêm nhiều sản phẩm bằng search/mã hàng.ư
- Tự lấy giá, tồn kho, VAT.
- Chiết khấu theo dòng và toàn đơn.
- Phí vận chuyển.
- Template:
  - Khách lẻ.
  - Đại lý.
  - Dự án.
- Xuất PDF có logo Huy Phát.
- Link báo giá online đẹp trên mobile.
- Theo dõi trạng thái:
  - Nháp.
  - Đã gửi.
  - Khách đã xem.
  - Đã duyệt.
  - Hết hạn.
- Chuyển báo giá thành đơn hàng.

Tiêu chí hoàn thành:

- Sale tạo báo giá trong admin dưới 2 phút.
- Khách mở link xem đẹp trên mobile.
- Admin biết báo giá nào đã được khách xem.

### 7. CRM khách hàng

Mục tiêu: quản lý khách mua lẻ, đại lý, dự án và chăm sóc lại hiệu quả.

Việc cần làm tiếp:

- Hồ sơ khách hàng đầy đủ:
  - Họ tên.
  - Công ty.
  - MST.
  - Email.
  - SĐT.
  - Địa chỉ.
  - Nhân viên phụ trách.
- Tag khách:
  - Đại lý.
  - Dự án.
  - Khách lẻ.
  - Cần VAT.
  - Khách tiềm năng.
- Ghi chú nội bộ.
- Lịch sử:
  - Đơn hàng.
  - Báo giá.
  - Chat.
  - Email.
  - Lần chăm sóc.
- Nhắc chăm sóc lại.
- Tự nhận diện khách cũ theo SĐT/email.

Tiêu chí hoàn thành:

- Sale mở profile khách thấy đủ đơn, báo giá, chat, ghi chú.
- Lọc được khách cần chăm sóc hôm nay.
- Khách cũ đặt lại không phải nhập lại toàn bộ thông tin.

### 8. Chat AI bán hàng nâng cao

Mục tiêu: AI tư vấn đúng sản phẩm, biết hỏi thêm và chuyển nhân viên đúng ngữ cảnh.

Việc cần làm tiếp:

- AI hiểu nhu cầu theo:
  - Cổng kết nối.
  - Thiết bị khách dùng.
  - Ngân sách.
  - Số lượng.
  - Yêu cầu VAT/dự án.
- AI hỏi thêm khi thiếu thông tin quan trọng.
- Gợi ý 3-5 sản phẩm kèm lý do.
- Ưu tiên còn hàng, đúng nhu cầu, giá phù hợp.
- Không gợi ý sản phẩm hết hàng nếu còn sản phẩm thay thế.
- Nút xem chi tiết/thêm giỏ đúng sản phẩm và biến thể.
- Chuyển nhân viên kèm:
  - Nhu cầu khách.
  - Sản phẩm đã gợi ý.
  - Sản phẩm khách đang xem.
  - Lịch sử chat.
- Admin đánh giá chất lượng câu trả lời AI.

Tiêu chí hoàn thành:

- Prompt `tôi cần hub kết nối usb-a, hdmi, và cổng lan` ra đúng hub có HDMI/LAN/USB-A.
- Nút thêm giỏ từ AI không bao giờ thêm sai sản phẩm.
- Nhân viên nhận đủ ngữ cảnh khi khách chuyển chat.

### 9. Marketing automation

Mục tiêu: tăng tỉ lệ quay lại và tỉ lệ chuyển đổi.

Việc cần làm tiếp:

- Popup khuyến mãi theo danh mục/thương hiệu.
- Email/Zalo chăm sóc khách bỏ giỏ hàng.
- Mã giảm giá cho khách mới.
- Campaign theo nhóm sản phẩm:
  - UNITEK.
  - Redragon.
  - Hub.
  - Cáp.
  - Bàn phím/chuột.
- Theo dõi:
  - Mở mail.
  - Click sản phẩm.
  - Chuyển đổi thành đơn.
- A/B testing tiêu đề email/popup.
- Segment khách hàng theo hành vi mua.

Tiêu chí hoàn thành:

- Admin tạo campaign và xem thống kê mở/click.
- Popup bật/tắt, đặt thời gian, ảnh và link.
- Khách bỏ giỏ hàng được ghi nhận và có thể chăm sóc lại.

## Phase 3: Hiệu năng, SEO và mobile

### 10. Tối ưu mobile/PWA

Mục tiêu: trải nghiệm mobile nhanh, gọn, không lệch banner, dễ đặt hàng.

Việc cần làm tiếp:

- Manifest PWA.
- Service worker cache app shell.
- Install as app.
- Mobile product gallery swipe mượt.
- Sticky cart/checkout/search.
- Banner mobile dùng ảnh riêng theo tỉ lệ chuẩn.
- Touch target đủ lớn.
- Header mobile gọn, không che nội dung.
- Chat icons không che CTA mua hàng.

Tiêu chí hoàn thành:

- Trang chủ mobile không tràn ngang.
- Banner mobile hiển thị trọn nội dung.
- Checkout mobile dùng được một tay.
- Lighthouse mobile cải thiện Performance và Best Practices.

### 11. SEO nâng cao

Mục tiêu: sản phẩm, danh mục và landing page dễ index, dễ chia sẻ.

Việc cần làm tiếp:

- Meta title/description tự động theo sản phẩm.
- Schema:
  - Product.
  - Breadcrumb.
  - Organization.
  - WebSite SearchAction.
- Sitemap tự động theo sản phẩm active.
- Canonical URL.
- OpenGraph ảnh sản phẩm.
- Landing page thương hiệu chuẩn SEO.
- Nội dung SEO ngắn cho danh mục thiếu mô tả.
- Kiểm tra 404 khi đổi ngôn ngữ.

Tiêu chí hoàn thành:

- Mỗi trang sản phẩm có Product schema hợp lệ.
- Link chia sẻ Facebook/Zalo có ảnh, tiêu đề, mô tả đúng.
- Sitemap không chứa sản phẩm hidden/out of stock nếu không muốn index.

### 12. Hiệu năng và ổn định

Mục tiêu: website tải nhanh và backend chịu được traffic thực tế.

Việc cần làm tiếp:

- Lazy load ảnh.
- Ưu tiên ảnh đầu trang.
- Cache danh mục, thương hiệu, landing page.
- Pagination server-side.
- Tối ưu query sản phẩm.
- Nén ảnh tự động khi upload.
- Cache static assets.
- Theo dõi lỗi frontend/backend.
- Log lỗi rõ khi API fail.
- Giảm dữ liệu first load ở home/category.

Tiêu chí hoàn thành:

- Trang chủ và danh mục tải nhanh hơn khi có nhiều sản phẩm.
- Không tải sản phẩm không cần thiết ở first load.
- Có log lỗi rõ để debug khi khách báo lỗi.

## Phase 4: Quản trị nâng cao và bảo mật

### 13. Phân quyền backend thật sự

Mục tiêu: mỗi vai trò chỉ thao tác đúng phần được phép.

Đã có:

- Role/permission backend.
- Ẩn menu/nút frontend theo quyền.
- Một số endpoint admin kiểm tra permission.
- Audit log cho nhiều thao tác nhạy cảm.

Việc cần làm tiếp:

- Rà soát toàn bộ endpoint admin để không còn endpoint thiếu permission.
- Permission chi tiết theo hành động:
  - view.
  - create.
  - update.
  - delete.
  - import.
  - export.
  - approve.
  - price update.
  - stock update.
- Test role thực tế:
  - sale.
  - kho.
  - marketing.
  - content.
  - viewer.
- Rate limit login/chat/search.
- CSRF/CORS chuẩn.
- Ẩn endpoint admin khỏi public flow.
- Audit log cho:
  - Login fail.
  - Export dữ liệu.
  - Import dữ liệu.
  - Xóa/sửa giá.
  - Restore backup.

Tiêu chí hoàn thành:

- User sale không xóa được sản phẩm.
- User kho chỉ cập nhật tồn kho và xem sản phẩm.
- Viewer không sửa/xóa/import/export được.
- Mọi thao tác import/export/xóa/sửa giá đều có log.

### 14. Backup/restore dữ liệu

Mục tiêu: giảm rủi ro mất dữ liệu khi import hoặc thao tác sai.

Việc cần làm tiếp:

- Backup thủ công từ admin.
- Backup tự động theo lịch.
- Restore có xác nhận nhiều bước.
- Lưu lịch sử backup.
- Chỉ admin đủ quyền mới được restore.
- Tự nhắc backup trước khi import số lượng lớn.

Tiêu chí hoàn thành:

- Trước khi import lớn có thể tạo backup.
- Restore có log người thao tác, thời gian, file nguồn.
- Có thể tải file backup theo quyền.

### 15. Analytics và báo cáo nâng cao

Mục tiêu: biết sản phẩm nào bán tốt, kênh nào hiệu quả, tồn kho nào cần xử lý.

Việc cần làm tiếp:

- Doanh thu theo ngày/tháng.
- Top sản phẩm, danh mục, thương hiệu.
- AOV.
- Repeat customer rate.
- Tỉ lệ chuyển đổi từ product page sang giỏ hàng.
- Tỉ lệ đơn từ chat AI/nhân viên.
- Sản phẩm tồn lâu, sắp hết hàng.
- Report builder.
- Export PDF/Excel/CSV.
- Scheduled report gửi email ngày/tuần/tháng.

Tiêu chí hoàn thành:

- Dashboard có số liệu phục vụ sale và quản lý.
- Báo cáo export đúng dữ liệu, đúng định dạng.
- Có thể lên lịch gửi báo cáo định kỳ.

## Backlog giao diện cần chăm tiếp

### Public site

- Trang chủ mobile gọn hơn, section không quá dài.
- Card sản phẩm thống nhất giữa home, category, landing page, related products.
- Banner PC/mobile tách riêng.
- Header có active state rõ.
- Footer gọn, không che nội dung mobile.
- Pagination đẹp và click chuẩn.
- Bộ lọc dropdown dễ click, không bị khuất.
- Link landing page theo thương hiệu gắn hợp lý.

### Trang sản phẩm

- Gallery ảnh lớn, rõ, có swipe mobile.
- Tổng quan không mất ảnh.
- Mô tả/thông số dịch được theo ngôn ngữ đang chọn.
- So sánh sản phẩm cùng loại chuẩn hơn.
- CTA mua hàng nổi bật trên mobile.
- Biến thể màu/kích thước đổi ảnh đúng logic.

### Admin

- Heading dùng font weight nhẹ, không quá thô.
- Bảng dữ liệu có filter, sort, export, bulk action.
- Form dài chia tab rõ ràng.
- Trạng thái loading/error rõ, không báo lỗi chung chung.
- Audit log xem được theo user, module, thời gian, IP.
- Import/export có hướng dẫn trực quan hơn nữa.

## Thứ tự triển khai đề xuất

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

## Ghi chú triển khai

- Không nên làm quá nhiều module lớn trong một lần vì dễ phát sinh lỗi dây chuyền.
- Mỗi phase cần test build frontend, build backend và test luồng chính.
- Các thay đổi liên quan dữ liệu cần migration rõ ràng.
- Các tính năng admin cần audit log ngay từ đầu.
- Các thay đổi public site cần kiểm tra cả mobile và PC.
