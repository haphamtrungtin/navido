# NAVIDO · Kết quả cải thiện ngày 31/12/2026

**Đã kiểm chứng luồng đặt món thử qua HTTPS trên máy cục bộ. Chưa mở bán thật.** Điểm 76/100 trong [báo cáo gốc](EXECUTIVE_SUMMARY.md) phản ánh phiên bản trước khi sửa. Đợt này kiểm tra lại các mục trong [backlog](ISSUE_BACKLOG.md), chưa chấm lại toàn bộ 11 nhóm.

## Kế hoạch và kết quả

| Giai đoạn | Mục | Thay đổi và bằng chứng |
|---|---|---|
| A · Phát hành | NV-1 | Nâng Next.js và eslint-config-next lên 16.5.3, cập nhật thư viện và lockfile. [pnpm audit --prod](evidence/remediation/nvdeps4.txt) từ 22 cảnh báo về 0 tại thời điểm kiểm tra. |
| A | NV-2 | Thêm [cấu hình staging](../docs/ordering-staging.md) tách khỏi trial, kiểm tra origin, cookie Secure và HttpOnly. Qua [hai đơn HTTPS](evidence/remediation/nvuat.txt), khách thấy kết quả giao hoặc từ chối. Quản lý đối soát thử tại quầy, không ghi nhận đã thu tiền. |
| A | NV-9 | Cập nhật kiểm thử theo liên kết thực đơn, hai chi nhánh, ảnh trang trí và lưới hiện tại. Dùng chung kiểm tra bố cục ở 390, 768 và 1440 px. Chờ React chuyển thanh di động vào body trước khi đo. [Ảnh menu](evidence/remediation/menu-390.jpg) · [Ảnh chi nhánh](evidence/remediation/visit-1440.jpg). |
| B · Sửa nhanh | NV-3 | HTTP 404/422 chỉ gọi một lần và báo không tìm thấy đơn. Lỗi tạm thời giới hạn ba lần gọi liên tiếp, cho phép thử lại thủ công. [Kiểm tra trình duyệt](evidence/remediation/nvverify4.txt) và [test bổ sung](../tests/components/receipt-retry.test.tsx). |
| B | NV-4 | Loại bỏ màu chữ mặc định xung đột ở nhãn. axe không phát hiện lỗi tương phản và tiêu đề tại hai trang Không gian và Xưởng rang tiếng Việt ở 390 và 1440 px. Phạm vi này chưa chứng minh tuân thủ toàn bộ WCAG. |
| B | NV-5 | Đã kiểm tra tiêu đề và noindex của staff, checkout, orders theo cả ba ngôn ngữ. |
| B | NV-11 | URL sai trong từng locale trả HTTP 404 kèm hai lối về trang chủ và thực đơn. [Log NV-4, 5, 11](evidence/remediation/nvverify4.txt). |
| C · Khách hàng | NV-6 | Bổ sung hướng dẫn 8–15 chữ số và liên kết lỗi với ô điện thoại, cuộn tới trường nhập sai. [Ảnh sau khi nhập 123](phone-after.jpg). |
| C | NV-7 | **Còn thiếu ảnh gốc.** [117 món, 108 ảnh](evidence/remediation/nvlocal4.txt). Hiện nhãn theo ngôn ngữ trong menu và giỏ hàng. Giữ bộ lọc quản trị để tìm [9 món còn thiếu](../docs/print-menu.md). Cần ảnh đúng món có quyền sử dụng hoặc xác nhận miễn ảnh. |
| D · Kỹ thuật | NV-8 | Tối ưu font, giới hạn phạm vi quét CSS, giảm dữ liệu dịch chuyển xuống trình duyệt và xử lý ảnh danh sách. Bỏ ước lượng chiều cao thẻ gây bất ổn khi kiểm thử cuộn. Xem số đo bên dưới. |
| D | NV-10 | [Kiểm tra SEO](evidence/remediation/nvverify4.txt) trên build có origin thử nghiệm đạt 18 URL, canonical tự trỏ, tối thiểu ba hreflang, og:image và ảnh trả 200. Chưa xác minh tên miền thật hoặc Google index. Không đặt origin thì sitemap vẫn rỗng. |
| E · Quản trị | NV-12 | Tìm và lọc đơn trên máy chủ, phân trang 50 đơn. [Tra cứu trang 5](evidence/remediation/nvorders.txt) tìm được NV-000000000205. Quản lý chi nhánh khác không thấy đơn này. Đối soát thử được lưu và đọc lại. |

## Đo hiệu năng

[12 mẫu Chrome](performance-after.jsonl) trên /vi/menu, mỗi cấu hình ba lần. LCP trung vị khi mở mới và khi tải lại lần lượt là **2,036 giây và 0,720 giây** trên mobile, **0,576 và 0,228 giây** trên desktop. CLS ghi nhận bằng 0. Mobile 390 × 844, CPU chậm 4 lần, độ trễ 100 ms, tải xuống 500 KB/s. Desktop 1440 × 900 không giới hạn tốc độ. Cả ba lần mở mới trên mobile dưới 2,5 giây. Mốc cũ 6,1 giây được đo khi máy có tải khác. Không quy toàn bộ chênh lệch cho thay đổi mã. Đây là số đo cục bộ, chưa có dữ liệu người dùng thật.

## Kiểm thử và giới hạn

**[Lần chạy Playwright cuối đạt 167/167](evidence/remediation/playwright.txt)** trong 2,2 phút trên Chromium, hai worker, không cần chạy lại ca riêng. Lệnh dùng bản build menu trên 127.0.0.1:3100.

```powershell
corepack pnpm test:e2e --workers=2 --output=test-results/last-run --trace=off --reporter=line --timeout=90000
```

- [Build Docker](evidence/remediation/build.txt) tạo 32/32 trang tĩnh. [TypeScript](evidence/remediation/nvts5.txt), [ESLint](evidence/remediation/nvlint5.txt), git diff --check và [235/235 bài Vitest](evidence/remediation/nvvitest4.txt) đạt. [Bốn kịch bản trial](evidence/remediation/trial.txt) trả mã 0.
- [Một lần chạy Chromium](evidence/remediation/nvconfirmed.txt) đạt 166/167. Chrome báo ERR_NO_BUFFER_SPACE khi mở /vi/about. [Chạy riêng ba lần](evidence/remediation/nvrecheck.txt) đạt 12/12 cho ca này và menu mobile ba ngôn ngữ. Bộ kiểm thử đã thay đổi so với audit ban đầu, số ca qua tăng không tương ứng với số lỗi sản phẩm đã sửa.
- [Prettier toàn kho](evidence/remediation/nvformat4.txt) còn báo 144 tệp. Không định dạng hàng loạt tài liệu, mẫu thiết kế và mã ngoài phạm vi. validate:assets cần thư mục ảnh nguồn, có thể chỉ định bằng pnpm validate:assets --source với đường dẫn tuyệt đối. Không dùng ảnh đã xuất làm chuẩn thay cho nguồn gốc. Kết quả Supabase và integration trong [audit trước](TEST_RESULTS.md) chưa được tính là kiểm thử lại.

## Trước khi mở bán

Hoàn thiện ảnh và xác nhận nội dung ba ngôn ngữ. Chạy lại trên staging thực với chứng chỉ hợp lệ và URL chính thức. Xác nhận quy trình nhận đơn, thông báo và thu tiền với cửa hàng. Môi trường thử dùng tên miền ví dụ ánh xạ về loopback và chứng chỉ tự ký, không giao dịch thật, không gửi SMS và không triển khai production.
