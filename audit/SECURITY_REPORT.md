# Kiểm soát và toàn vẹn dữ liệu

**Ưu tiên trước phát hành**. [pnpm audit --prod](evidence/logs/dependencies.json) báo 22 cảnh báo trên 158 dependency được thống kê, gồm 3 critical, 5 high, 13 moderate, 1 low. Ba critical được công cụ gắn với Next.js đang cài 16.3.4. Cần kiểm tra phạm vi ảnh hưởng và bản vá tương thích. Không suy ra đã có xâm nhập hay có thể khai thác chỉ từ cảnh báo.

- [Phân quyền](evidence/logs/qa-admin.txt) cho thấy khách chưa đăng nhập không đọc được dữ liệu vận hành. Staff chỉ có dữ liệu chi nhánh của mình. Phiên bị vô hiệu hóa trả 401. Manager thử có một chi nhánh và danh sách tài khoản trống. HTML admin có thể trả 200 trước khi điều hướng về login, cần phân biệt với API dữ liệu.
- [Cookie và HTTP](evidence/extra.jsonl) cho thấy navido_ops HttpOnly, SameSite Strict, Secure false trên HTTP local. Hai handler giới hạn origin và host local. Không tái sử dụng cấu hình thử làm production. Chưa kiểm chứng TLS, HSTS, CSP của reverse proxy hoặc cấu hình domain thật.
- [Kiểm tra nghiệp vụ có sẵn](evidence/logs/check-trial.txt) chạy hai lần. Backend tính lại tiền và kiểm tra báo giá ngay trong giao dịch. [Đổi giá, chặn bán và mất phiên](evidence/changes.jsonl) xác nhận từ chối báo giá cũ và không trả receipt khi mất cookie.
- Schema Zod, truy vấn có tham số và khóa theo phiên/intent ở src/app/api/ordering/route.ts:180–210 hỗ trợ toàn vẹn dữ liệu. Giới hạn theo tiến trình không chứng minh kiểm soát trên nhiều replica.

Giới hạn ở kiểm tra phòng thủ, quy trình sử dụng bình thường và bộ regression cục bộ. Không thử tấn công, dò khóa, khai thác, kiểm tải rate limit, truy cập hệ thống ngoài hoặc xác nhận toàn bộ rủi ro XSS, CSRF, injection và lộ bí mật. Điểm bảo mật phản ánh phần đã quan sát.
