# Lộ trình cải thiện

## A · Điều kiện phát hành

### NV-1 · P1 · Cảnh báo mức critical trong Next.js

Cập nhật dependency theo bản vá tương thích rồi chạy lại audit và regression. **Tác động** Cần rà soát trước phát hành. **Công sức** 1–2 ngày. **Phụ thuộc** Lockfile và changelog.

Toàn site · package.json và pnpm-lock.yaml

**Nghiệm thu** Không còn critical/high chưa được xử lý hoặc chấp thuận có hồ sơ.

### NV-2 · P1 · Đặt hàng chỉ chạy trong môi trường thử

Giữ giới hạn trial. Xây dựng cấu hình vận hành riêng với HTTPS, phiên an toàn, thông báo và đối soát tại quầy. **Tác động** Không thể coi đơn thử là giao dịch thực. **Công sức** 3–5 ngày tối thiểu. **Phụ thuộc** Quyết định nghiệp vụ và môi trường staging.

/vi/checkout, /admin · src/proxy.ts, src/app/api/{ordering,operations}/route.ts

**Nghiệm thu** UAT đơn staging từ khách đến quầy, từ chối, hoàn tất và đối soát được.

### NV-9 · P1 · Regression chưa đạt

Đối chiếu từng case với hợp đồng UX, tách ảnh trang trí, sửa lỗi thật trước khi cập nhật baseline. **Tác động** Chưa có tín hiệu phát hành đáng tin cậy. **Công sức** 1–3 ngày. **Phụ thuộc** Duyệt CTA và ảnh chuẩn.

Trang công khai · tests/e2e/conversion.spec.ts:54, discovery-a11y.spec.ts:51 và home-visual.spec.ts

**Nghiệm thu** Suite chạy xanh hoặc có ngoại lệ ghi rõ từng case, không xóa assertion để làm xanh.

## B · Sửa nhanh

### NV-3 · P2 · Mã đơn sai báo mất kết nối và lặp yêu cầu

Xử lý 422 như lỗi mã không hợp lệ, giới hạn retry lỗi tạm thời. **Tác động** Gây hiểu nhầm và tăng số request. **Công sức** 2–4 giờ. **Phụ thuộc** Bản dịch VI/EN/KO.

/vi/orders/bad · src/features/ordering/confirmation.tsx:29–38, src/app/api/ordering/route.ts:50–51

**Nghiệm thu** Mã sai tối đa một request, không báo mất mạng, mã đúng tiếp tục cập nhật.

### NV-4 · P2 · Nhãn tối gần như biến mất

Tạo biến thể nhãn sáng trên nền tối, giữ bảng màu hiện tại. **Tác động** Khó đọc phân mục. **Công sức** 2–4 giờ. **Phụ thuộc** Kiểm tra CSS sau build.

/vi/our-space và /vi/roastery · src/components/ui/eyebrow.tsx:7, src/sections/our-space/space-callout.tsx:20

**Nghiệm thu** Axe hết lỗi tương phản và đọc được trên ảnh mobile/desktop.

### NV-5 · P2 · Tab giao dịch thiếu tiêu đề

Thêm tiêu đề theo locale, giữ noindex và tránh đưa dữ liệu cá nhân lên tab. **Tác động** Khó đổi tab và định hướng bằng trình đọc màn hình. **Công sức** 2–3 giờ. **Phụ thuộc** Chuỗi dịch.

/{locale}/checkout, staff, orders/[reference] · src/app/[locale]/{checkout,staff,orders/[reference]}/page.tsx

**Nghiệm thu** Cả 9 mẫu có title và noindex.

### NV-11 · P3 · Trang 404 mặc định tiếng Anh

Đưa lỗi không khớp về màn hình theo locale, thêm link menu và trang chủ. **Tác động** Điểm cụt cho khách. **Công sức** 0,5 ngày. **Phụ thuộc** Routing i18n.

/vi/404 · src/app/[locale]/not-found.tsx và routing

**Nghiệm thu** Trả 404 đúng ngôn ngữ, có liên kết hoạt động.

## C · Trải nghiệm mua hàng

### NV-6 · P2 · Hướng dẫn sửa số điện thoại khó thấy trên mobile

Thêm hướng dẫn 8–15 chữ số, liên kết lỗi bằng aria-describedby và chừa khoảng cuộn cho header. **Tác động** Người mua có thể phải dò lại trường. **Công sức** 0,5 ngày. **Phụ thuộc** Bản dịch.

/vi/checkout · src/features/ordering/checkout.tsx:289–295

**Nghiệm thu** Nhập sai thấy nhãn, trường, lỗi đúng locale và không gửi đơn.

### NV-7 · P3 · 9 món chưa có ảnh

Bổ sung ảnh có quyền sử dụng, ưu tiên món đang bán. **Tác động** Khó so sánh món bằng hình ảnh. **Công sức** 1 ngày sau khi có ảnh. **Phụ thuộc** Quán cung cấp ảnh.

/admin/menu · src/features/menu/data/print-menu.json

**Nghiệm thu** Bộ lọc còn 0 món cần ảnh hoặc có ngoại lệ được duyệt.

## D · Tối ưu kỹ thuật

### NV-8 · P2 · Menu tốn thời gian khi mở lần đầu trên mobile

Đo lại độc lập, rà soát font, CSS, tách mã dialog và giảm JS chưa dùng. **Tác động** Chậm thấy menu lúc vào lần đầu. **Công sức** 2–4 ngày. **Phụ thuộc** Trace Chrome trên máy rảnh.

/vi/menu · src/features/menu/components/menu-browser.tsx, src/app/[locale]/layout.tsx

**Nghiệm thu** Ba lần đo lại cùng điều kiện đạt mục tiêu, giỏ hàng hoạt động.

### NV-10 · P2 · Build local chưa có URL chuẩn và sitemap

Thiết lập NEXT_PUBLIC_SITE_URL ở build staging, bổ sung og:image và assertion sitemap. **Tác động** Rủi ro discovery nếu cấu hình phát hành tương tự. **Công sức** 0,5–1 ngày. **Phụ thuộc** Origin đã xác minh.

/sitemap.xml và 18 trang công khai · src/lib/metadata.ts, src/lib/site-url.ts

**Nghiệm thu** 18 URL hợp lệ, canonical tự trỏ, alternates đúng locale và ảnh chia sẻ HTTP 200.

## E · Mở rộng

### NV-12 · P3 · Cần kiểm chứng khả năng tra cứu khi lượng đơn lớn

Đo với dữ liệu giả lớn rồi bổ sung tìm kiếm và phân trang phía server theo chi nhánh khi cần. **Tác động** Có thể khó tra cứu lịch sử ở cửa hàng đông. **Công sức** 2–3 ngày. **Phụ thuộc** Yêu cầu lưu lịch sử.

/admin/orders · src/app/api/operations/route.ts

**Nghiệm thu** Đơn thứ 201 tìm được đúng quyền trong bộ dữ liệu thử.

