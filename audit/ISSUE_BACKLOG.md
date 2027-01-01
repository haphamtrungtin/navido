# Backlog NAVIDO

Các mức P1 về phát hành bao gồm rủi ro và điều kiện vận hành. Chưa xác minh sự cố P0. Công sức là ước lượng kỹ thuật.

## NV-1 · P1 · Bảo trì dependency · Cảnh báo mức critical trong Next.js

- **Phạm vi** Toàn site · package.json và pnpm-lock.yaml
- **Điều kiện và thao tác** Bản cài frozen. Chạy pnpm audit --prod --json.
- **Kỳ vọng** Không còn cảnh báo nghiêm trọng chưa phân loại.
- **Thực tế** 22 cảnh báo, 3 critical và 5 high. Cả ba critical thuộc Next.js 16.3.4. [Bằng chứng](evidence/logs/dependencies.json)
- **Nguyên nhân và giới hạn** Lockfile phân giải phiên bản bị registry cảnh báo. Khả năng ảnh hưởng thực tế chưa đánh giá..
- **Tác động** Cần rà soát trước phát hành.
- **Đề xuất** Cập nhật dependency theo bản vá tương thích rồi chạy lại audit và regression. Ước tính 1–2 ngày.
- **Tin cậy** Cao với quan sát local, chưa xác nhận mức ảnh hưởng production.

## NV-2 · P1 · Vận hành · Đặt hàng chỉ chạy trong môi trường thử

- **Phạm vi** /vi/checkout, /admin · src/proxy.ts, src/app/api/{ordering,operations}/route.ts
- **Điều kiện và thao tác** So sánh bản menu và trial. Đặt đơn và kiểm tra DB.
- **Kỳ vọng** Nếu kinh doanh online, đơn phải đi đến quán và có quy trình xác nhận.
- **Thực tế** Menu trả 404 admin. Trial chỉ nhận origin localhost cổng 3101, đơn unpaid, không gửi đến quán. [Bằng chứng](evidence/logs/local2.txt)
- **Nguyên nhân và giới hạn** Ràng buộc thiết kế của hai cấu hình. Đây là điều kiện phát hành, không phải lỗi trial..
- **Tác động** Không thể coi đơn thử là giao dịch thực.
- **Đề xuất** Giữ giới hạn trial. Xây dựng cấu hình vận hành riêng với HTTPS, phiên an toàn, thông báo và đối soát tại quầy. Ước tính 3–5 ngày tối thiểu.
- **Tin cậy** Cao với quan sát local, chưa xác nhận mức ảnh hưởng production.

## NV-3 · P2 · Chức năng · Mã đơn sai báo mất kết nối và lặp yêu cầu

- **Phạm vi** /vi/orders/bad · src/features/ordering/confirmation.tsx:29–38, src/app/api/ordering/route.ts:50–51
- **Điều kiện và thao tác** Mở URL sai và đợi 10 giây.
- **Kỳ vọng** Báo không tìm thấy rồi dừng.
- **Thực tế** Ba phản hồi 422 ở 1.607, 5.669 và 9.732 ms. Giao diện báo không thể kết nối. [Bằng chứng](evidence/verify.jsonl)
- **Nguyên nhân và giới hạn** Client chỉ dừng khi gặp 404, 422 vẫn hẹn giờ 4 giây.
- **Tác động** Gây hiểu nhầm và tăng số request.
- **Đề xuất** Xử lý 422 như lỗi mã không hợp lệ, giới hạn retry lỗi tạm thời. Ước tính 2–4 giờ.
- **Tin cậy** Cao với trường hợp đã thử.

## NV-4 · P2 · Accessibility · Nhãn tối gần như biến mất

- **Phạm vi** /vi/our-space và /vi/roastery · src/components/ui/eyebrow.tsx:7, src/sections/our-space/space-callout.tsx:20
- **Điều kiện và thao tác** Mở vùng nền tối và chạy axe.
- **Kỳ vọng** Chữ nhỏ tương phản ≥4,5:1.
- **Thực tế** Axe đo 1,36:1 và 1,40:1. Ảnh vi_roastery-375.jpg cho thấy nhãn tối. [Bằng chứng](evidence/accessibility/axe.jsonl)
- **Nguyên nhân và giới hạn** Màu espresso mặc định được tính trên nền tối.
- **Tác động** Khó đọc phân mục.
- **Đề xuất** Tạo biến thể nhãn sáng trên nền tối, giữ bảng màu hiện tại. Ước tính 2–4 giờ.
- **Tin cậy** Cao với trường hợp đã thử.

## NV-5 · P2 · Accessibility · Tab giao dịch thiếu tiêu đề

- **Phạm vi** /{locale}/checkout, staff, orders/[reference] · src/app/[locale]/{checkout,staff,orders/[reference]}/page.tsx
- **Điều kiện và thao tác** Mở từng trang rồi đọc document.title.
- **Kỳ vọng** Tiêu đề cục bộ hóa, có mục đích rõ ràng.
- **Thực tế** 9 trang thuộc ba locale có title trống. Axe xác nhận ở VI. [Bằng chứng](evidence/routes.jsonl)
- **Nguyên nhân và giới hạn** Metadata riêng khai báo robots nhưng chưa đặt title.
- **Tác động** Khó đổi tab và định hướng bằng trình đọc màn hình.
- **Đề xuất** Thêm tiêu đề theo locale, giữ noindex và tránh đưa dữ liệu cá nhân lên tab. Ước tính 2–3 giờ.
- **Tin cậy** Cao với trường hợp đã thử.

## NV-6 · P2 · Checkout · Hướng dẫn sửa số điện thoại khó thấy trên mobile

- **Phạm vi** /vi/checkout · src/features/ordering/checkout.tsx:289–295
- **Điều kiện và thao tác** Chrome tiếng Anh, 390 px, nhập 123 rồi gửi.
- **Kỳ vọng** Nêu rõ yêu cầu và hiển thị trường cần sửa.
- **Thực tế** Chrome hiện Please match the requested format phía dưới header. Ảnh không thấy trường điện thoại. [Bằng chứng](evidence/screenshots/extra-invalid-phone.jpg)
- **Nguyên nhân và giới hạn** Phụ thuộc pattern gốc của trình duyệt.
- **Tác động** Người mua có thể phải dò lại trường.
- **Đề xuất** Thêm hướng dẫn 8–15 chữ số, liên kết lỗi bằng aria-describedby và chừa khoảng cuộn cho header. Ước tính 0,5 ngày.
- **Tin cậy** Cao với trường hợp đã thử.

## NV-7 · P3 · Catalog · 9 món chưa có ảnh

- **Phạm vi** /admin/menu · src/features/menu/data/print-menu.json
- **Điều kiện và thao tác** Mở danh mục owner, lọc thiếu ảnh.
- **Kỳ vọng** Món có ảnh đại diện phù hợp.
- **Thực tế** 9/117 bản ghi thiếu ảnh, danh sách trong extra.jsonl mục missing. [Bằng chứng](evidence/screenshots/admin_menu-375.jpg)
- **Nguyên nhân và giới hạn** Dữ liệu ảnh trống, không phải ảnh HTTP bị hỏng.
- **Tác động** Khó so sánh món bằng hình ảnh.
- **Đề xuất** Bổ sung ảnh có quyền sử dụng, ưu tiên món đang bán. Ước tính 1 ngày sau khi có ảnh.
- **Tin cậy** Cao với trường hợp đã thử.

## NV-8 · P2 · Hiệu năng · Menu tốn thời gian khi mở lần đầu trên mobile

- **Phạm vi** /vi/menu · src/features/menu/components/menu-browser.tsx, src/app/[locale]/layout.tsx
- **Điều kiện và thao tác** Chrome cold 390 px ×4 CPU, 100 ms, 500 KB/s.
- **Kỳ vọng** Mục tiêu nội bộ LCP lab ≤2,5 s.
- **Thực tế** Median 6,1 s cold so với 2,1 s warm. Lighthouse mobile 46/100. [Bằng chứng](evidence/performance/results.jsonl)
- **Nguyên nhân và giới hạn** Font, CSS và JS là ứng viên cần profile. Máy chạy song song nhiều suite..
- **Tác động** Chậm thấy menu lúc vào lần đầu.
- **Đề xuất** Đo lại độc lập, rà soát font, CSS, tách mã dialog và giảm JS chưa dùng. Ước tính 2–4 ngày.
- **Tin cậy** Cao với quan sát local, chưa xác nhận mức ảnh hưởng production.

## NV-9 · P1 · QA · Regression chưa đạt

- **Phạm vi** Trang công khai · tests/e2e/conversion.spec.ts:54, discovery-a11y.spec.ts:51 và home-visual.spec.ts
- **Điều kiện và thao tác** Chạy Playwright với bản build menu.
- **Kỳ vọng** Bộ test nhất quán với UX được duyệt.
- **Thực tế** Test tìm tel trên thanh mobile, Google Maps trực tiếp, 6 ảnh main thay vì 5. Có kiểm tra mọi alt phải có chữ. [Bằng chứng](evidence/logs/e2e2.txt)
- **Nguyên nhân và giới hạn** Nhiều selector và số lượng kỳ vọng khác DOM hiện tại. Chưa phân loại hết từng case..
- **Tác động** Chưa có tín hiệu phát hành đáng tin cậy.
- **Đề xuất** Đối chiếu từng case với hợp đồng UX, tách ảnh trang trí, sửa lỗi thật trước khi cập nhật baseline. Ước tính 1–3 ngày.
- **Tin cậy** Cao với quan sát local, chưa xác nhận mức ảnh hưởng production.

## NV-10 · P2 · SEO · Build local chưa có URL chuẩn và sitemap

- **Phạm vi** /sitemap.xml và 18 trang công khai · src/lib/metadata.ts, src/lib/site-url.ts
- **Điều kiện và thao tác** Build không thiết lập origin đã xác minh, đọc HTML và sitemap.
- **Kỳ vọng** Bản phát hành có canonical, alternates, sitemap và ảnh chia sẻ.
- **Thực tế** Sitemap rỗng, thiếu canonical, hreflang và og:image. Chưa kiểm chứng domain thực. [Bằng chứng](evidence/http.jsonl)
- **Nguyên nhân và giới hạn** Khi siteUrl null, metadata bỏ alternates và sitemap trả mảng rỗng. OG image cần kiểm tra riêng..
- **Tác động** Rủi ro discovery nếu cấu hình phát hành tương tự.
- **Đề xuất** Thiết lập NEXT_PUBLIC_SITE_URL ở build staging, bổ sung og:image và assertion sitemap. Ước tính 0,5–1 ngày.
- **Tin cậy** Cao với quan sát local, chưa xác nhận mức ảnh hưởng production.

## NV-11 · P3 · UX · Trang 404 mặc định tiếng Anh

- **Phạm vi** /vi/404 · src/app/[locale]/not-found.tsx và routing
- **Điều kiện và thao tác** Mở đường dẫn VI không tồn tại.
- **Kỳ vọng** Trang lỗi tiếng Việt có đường quay lại.
- **Thực tế** HTTP 404 với This page could not be found và không có CTA [Bằng chứng](evidence/screenshots/vi_404-375.jpg)
- **Nguyên nhân và giới hạn** Đường dẫn không khớp hiển thị fallback của framework.
- **Tác động** Điểm cụt cho khách.
- **Đề xuất** Đưa lỗi không khớp về màn hình theo locale, thêm link menu và trang chủ. Ước tính 0,5 ngày.
- **Tin cậy** Cao với trường hợp đã thử.

## NV-12 · P3 · Admin · Cần kiểm chứng khả năng tra cứu khi lượng đơn lớn

- **Phạm vi** /admin/orders · src/app/api/operations/route.ts
- **Điều kiện và thao tác** Đọc truy vấn và chú thích danh sách.
- **Kỳ vọng** Quản lý tra được đơn cũ theo mã khi cần.
- **Thực tế** Truy vấn giới hạn 200 đơn, ưu tiên đơn đang xử lý. Chưa thử trên 200 đơn. [Bằng chứng](evidence/screenshots/admin_orders-375.jpg)
- **Nguyên nhân và giới hạn** Giới hạn được công bố của bản thử.
- **Tác động** Có thể khó tra cứu lịch sử ở cửa hàng đông.
- **Đề xuất** Đo với dữ liệu giả lớn rồi bổ sung tìm kiếm và phân trang phía server theo chi nhánh khi cần. Ước tính 2–3 ngày.
- **Tin cậy** Cao với quan sát local, chưa xác nhận mức ảnh hưởng production.

