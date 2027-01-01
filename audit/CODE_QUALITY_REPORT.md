# Kiến trúc và chất lượng mã

Next.js 16.3.4 App Router, React 19, TypeScript 6, next-intl VI/EN/KO, Tailwind 4. Domain menu, ordering và operations tách theo feature. Route Handlers dùng postgres, Zod, Sharp. Bản menu dùng PostgreSQL 17 đọc view. Trial thêm writer, tài khoản vận hành, chi nhánh, promo, ảnh, đơn và lịch sử. Supabase có migration, auth và suite riêng. Docker standalone build qua pnpm validate:menu và next build, không deploy.

## Các điểm cần giữ hoặc cải thiện

- Giữ quy tắc giá và chuyển trạng thái ở domain/server. Kiểm tra lại giá trong giao dịch và ghi sự kiện cùng đơn đã được đối chiếu với DB.
- Tách xử lý lỗi cố định khỏi lỗi tạm thời trong confirmation.tsx:29–38. test cần bao phủ cả 404 và 422. NV-3.
- src/features/operations/model.ts định nghĩa thao tác có kiểu. API load trả khoảng 97 KB trên dữ liệu nhỏ. Theo dõi độ trễ inbox, kích thước payload và lịch sử trước khi tăng số cửa hàng. Chưa có bằng chứng cần viết lại kiến trúc.
- Bộ test cũ ràng buộc số lượng món, ảnh, URL CTA và cấu trúc DOM. Phân tách hợp đồng nội dung được duyệt khỏi kiểm tra giá, điều hướng và accessibility. NV-9.
- Lint, TypeScript, build và Vitest chạy được. Prettier báo 169 file trong bản sao kể cả tài liệu và artifact. Không tự động format. validate:assets phụ thuộc thư mục bên ngoài repo. Cần tài liệu hóa cách cung cấp nguồn ảnh cho CI.
- Thêm telemetry tổng hợp cho thời gian xác nhận, số lần recover và lỗi theo mã HTTP, tránh ghi thông tin cá nhân. Không kiểm chứng giám sát production.

Xem [kết quả](TEST_RESULTS.md), [dịch vụ build](evidence/logs/docker.txt), [lộ trình](IMPROVEMENT_ROADMAP.md).
