# NAVIDO · Luồng đặt món thử trên Docker

[Khách đặt thử](http://127.0.0.1:3100/vi/menu) · [Quầy thử](http://127.0.0.1:3100/vi/staff) · [Ảnh kiểm tra](implementation/index.html)

[Quản trị PostgreSQL](http://127.0.0.1:3100/admin/login) · [Vận hành và sao lưu](operations/README.md)

## Cách thử trong hai cửa sổ

1. Mở trang khách trên cổng 3100, thêm Egg Benedict và Avocado Coffee. Kiểm tra giá gốc 315.000đ, giảm 19.000đ, còn 296.000đ. Có thể đổi số lượng, ghi chú, sửa cấu hình, xóa rồi hoàn tác. Chọn Tiếp tục trong giỏ.
2. Chọn Nam Quang 1 hoặc Hưng Phước 2 và một giờ còn hiệu lực. Nhập tên giả và số thử 0900000000. Không dùng dữ liệu thật. Nhấn Gửi đơn thử. Hệ thống hiển thị mã đơn, chưa có xác nhận từ quán.
3. Mở quầy trên cổng 3100. Lấy giá trị biến STAFF_NQ cho Nam Quang 1 hoặc STAFF_HP cho Hưng Phước 2 từ file .env.compose tại thư mục gốc, không nhập phần tên biến hoặc dấu bằng. Không chia sẻ file, không gửi khóa qua chat. Dùng hai hồ sơ trình duyệt nếu cần đăng nhập hai quầy đồng thời.
4. Tiếp nhận, chuyển sang chuẩn bị, báo sẵn sàng và hoàn tất. Hoặc nhập lý do từ chối khi đơn còn mới. Trang khách tự đọc lại mỗi 4 giây, quầy mỗi 3,5 giây. Không có thông báo ngoài trình duyệt. Đơn vẫn chưa thanh toán sau khi hoàn tất.
5. Xem lại đơn trong cùng trình duyệt và địa chỉ gốc. Mã đơn riêng lẻ không đủ quyền truy cập. Phiên khách tối đa 24 giờ, quầy tối đa 8 giờ và đăng nhập lại nếu ứng dụng khởi động lại.

## Vận hành local

Dùng một dự án navido-trial tại 127.0.0.1:3100 cho menu, giỏ hàng, quầy và quản trị. Giữ nguyên volume navido-trial_database.

Từ PowerShell tại thư mục dự án, chỉ trên máy mới chưa có .env.compose, chạy `node scripts/setup-local.mjs` một lần. Trên máy hiện tại khóa đã tạo. Nếu nâng cấp từ bản chưa có admin, chạy `node scripts/setup-operations.mjs` một lần để bổ sung hai khóa vào .env.compose. Dùng chính xác tên project và file môi trường sau.

~~~powershell
docker compose --env-file .env.compose up -d --build
docker compose --env-file .env.compose ps
docker compose --env-file .env.compose logs --tail 80 web
docker compose --env-file .env.compose stop
~~~

Dùng lại lệnh up để chạy tiếp. Giữ volume và .env.compose. Chưa thiết kế để mở cổng này ra Internet. Chỉ chấp nhận origin loopback cổng 3100. Web thử có tài khoản riêng ghi schema trial, không nâng quyền navido_reader. Xem lại chi nhánh bằng bảng trial.branches trong DB thử. Cột paused tắt lịch và blocked chứa danh sách mã món không nhận.

## Kiểm tra lại

Chạy khi navido-trial đang hoạt động. Hai script trial và qa-ordering tạo bản ghi thử trong database riêng. Script trình duyệt dùng Google Chrome cài tại máy và @playwright/test đã có trong dự án. Không bật thanh toán hoặc thông báo ngoài.

~~~powershell
node scripts/check-trial.mjs
node scripts/qa-ordering.mjs
node scripts/check-local-menu.mjs
corepack pnpm test --maxWorkers=3 --testTimeout=20000
~~~

## Những giả định chỉ dùng để thử

- Cả hai quán có lịch mẫu mỗi ngày 07:00–22:00 theo giờ TP.HCM. Thời gian chuẩn bị tối thiểu 15 phút, chọn theo bước 15 phút trong 24 giờ kế tiếp. Ngày đầy đủ có giờ nhận 07:15–22:00. Chưa xác nhận giờ thực tế, ngày nghỉ, công suất và giờ chốt.
- Một món nhóm brunch ghép với một đồ uống đủ điều kiện có giá cơ bản cao nhất. Giảm 20% trên giá cơ bản, không tính phụ phí. Nhóm đồ uống trong src/features/ordering/domain.ts. Không tính chai cô đặc. Cần chốt danh mục và cách tính trước khi bán.
- Chỉ dùng tùy chọn có dữ liệu theo món, không tự tạo nóng/lạnh, sữa, đường, đá. Giới hạn thử 99 đơn vị mỗi dòng, 50 dòng, ghi chú món 200 ký tự và ghi chú đơn 400 ký tự.
- Một quán mỗi đơn, trả tại quầy chỉ mô phỏng. Không thu tiền, xác nhận đã thanh toán, kết nối POS, Zalo hoặc giao hàng.

## Khác biệt so với kế hoạch kỹ thuật

Trong bản thử, API chung POST /api/ordering phân biệt thao tác bằng action. Tài khoản nhân viên là khóa thử theo quán, phiên lưu trong bộ nhớ một tiến trình. Khi cần nhiều thiết bị hay nhân viên thực phải thay bằng danh tính riêng có phân quyền và thu hồi. Đơn lưu ảnh chụp dữ liệu món trong orders.summary kiểu jsonb, khóa chống gửi trùng gắn với phiên khách và ý định gửi, lịch sử trong trial.events. Không có hàng đợi gửi dịch vụ ngoài. Quầy hiển thị tối đa 100 đơn, ưu tiên đơn đang xử lý. Mở rộng phân trang và cảnh báo quá hạn khi vận hành thật.

Trước mở bán cần duyệt chính sách, lịch, thanh toán, bảo vệ dữ liệu liên hệ, thời hạn lưu, quản lý nhân viên, theo dõi ca, sao lưu và diễn tập phục hồi. Cần migration sản xuất riêng, HTTPS và kiểm thử tải, thiết bị thật, trình đọc màn hình. Không chuyển môi trường thử thành production bằng đổi biến môi trường.
