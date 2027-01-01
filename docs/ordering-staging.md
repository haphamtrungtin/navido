# Đặt món thử qua HTTPS

Chỉ dùng dữ liệu giả và cơ sở dữ liệu riêng. Cấu hình này dành cho nghiệm thu, không thu tiền hay gửi SMS. Đối soát thử ghi lại giao dịch kiểm tra, không đổi trạng thái thanh toán.

## Khởi động

Từ một bản sao riêng, tạo tệp biến môi trường mới. Giữ các khóa ngoài Git và không dùng lại thông tin đăng nhập thật. Thay tên miền ví dụ bằng origin HTTPS đã xác minh, không kèm đường dẫn.

```powershell
if (Test-Path .env.compose) { throw 'Hãy dùng thư mục thử nghiệm mới' }
node scripts/setup-local.mjs
$env:NAVIDO_PORT = '3115'
$env:NAVIDO_STAGING_ORIGIN = 'https://navido.example'
docker compose -p navido-uat --env-file .env.compose -f compose.yaml -f compose.override.yaml -f compose.staging.yaml up -d --build
```

Đặt reverse proxy HTTPS trên cùng máy trỏ đến 127.0.0.1:3115. Giữ nguyên Host và Origin, chuyển tiếp giao thức HTTPS. Giới hạn truy cập trong nhóm thử nghiệm. Compose không tự cấp chứng chỉ. Khi đổi tên miền, build lại để URL trong metadata và origin lúc chạy khớp nhau.

## Nghiệm thu

1. Kiểm tra /sitemap.xml có 18 URL thuộc đúng tên miền. Mở /vi/menu rồi đặt hai đơn nhận tại quầy bằng dữ liệu giả, lưu mã và tổng tiền.
2. Dùng phiên trình duyệt khác vào /admin. Xác minh người trực quầy thấy đơn đúng chi nhánh. Chuyển đơn đầu qua các bước chuẩn bị, sẵn sàng và hoàn tất. Kiểm tra lại trên trang đơn của khách.
3. Dùng quyền chủ hoặc quản lý đối soát thử đúng số tiền một lần. Tải lại danh sách và kiểm tra bản ghi. Từ chối đơn thứ hai và xác nhận trạng thái ở phía khách.
4. Dừng riêng dự án thử nghiệm bằng lệnh dưới đây trong cùng phiên PowerShell. Lệnh giữ lại volume cho lần kiểm tra tiếp theo.

```powershell
docker compose -p navido-uat --env-file .env.compose -f compose.yaml -f compose.override.yaml -f compose.staging.yaml down
```
