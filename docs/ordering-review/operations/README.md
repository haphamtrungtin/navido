# NAVIDO · Quản trị và vận hành thử

[Đăng nhập](http://127.0.0.1:3100/admin/login) · [Thực đơn khách](http://127.0.0.1:3100/vi/menu) · [Ảnh đối chiếu](index.html) · [Luồng quầy](../local-trial.md)

## Dùng thử

Mở cổng 3100 trên máy đang chạy Docker. Tên đăng nhập chủ quán là `owner`. Mật khẩu là giá trị sau dấu bằng của `NAVIDO_OWNER_KEY` trong `.env.compose`. Giữ tệp này ở máy cục bộ, không đưa lên Git, ảnh chụp màn hình hay cuộc trò chuyện. Khóa STAFF_NQ và STAFF_HP vẫn dành riêng cho trang quầy thử.

| Vai trò | Đơn hàng | Thực đơn | Chi nhánh | Tài khoản và ưu đãi |
| --- | --- | --- | --- | --- |
| Chủ quán | Cả hai cơ sở | Sửa và xuất bản | Cả hai | Có |
| Quản lý | Cơ sở được cấp | Xem | Đổi giờ nhận đơn, tạm dừng, đánh dấu hết món tại cơ sở | Không |
| Nhân viên | Cơ sở được cấp | Xem | Xem | Không |

1. Vào Nhân sự để cấp tài khoản theo chi nhánh. Thay đổi vai trò, khóa hoặc đặt lại mật khẩu sẽ thu hồi phiên cũ. Phiên quản trị kéo dài 8 giờ.
2. Vào Thực đơn, chọn bộ lọc Chưa có ảnh. Gắn ảnh đúng món hoặc giữ No Image. Ảnh tải lên được chuyển sang WebP, lưu ngay vào thư viện PostgreSQL kể cả khi hủy sửa món. URL ảnh thử có thể xem được nếu có liên kết. Chỉ tải ảnh sản phẩm phù hợp để công khai.
3. Món mới mặc định ẩn. Tên tiếng Việt bắt buộc. Nhập giá bằng đồng, kiểm tra phụ thu và giới hạn của từng nhóm tùy chọn. Bỏ Hiển thị để lưu món ngoài menu. Bỏ Còn món để tạm hết toàn hệ thống. Thao tác thứ tự danh mục yêu cầu số chưa dùng. Chỉ danh mục có món xuất bản mới hiện cho khách.
4. Vào Chi nhánh để điều chỉnh riêng Nam Quang 1 hoặc Hưng Phước 2. Giờ và thời gian chuẩn bị là tham số thử nghiệm. Giờ này không sửa thông tin liên hệ trên trang chủ. Món hết tại chi nhánh được máy chủ kiểm tra ở bước báo giá và gửi đơn.
5. Ưu đãi áp dụng cho hai cơ sở theo giờ Việt Nam. Mỗi món brunch giảm 20% giá gốc một thức uống đủ điều kiện. Thay đổi menu hoặc lịch ưu đãi cần tải lại trang khách đã mở. Khi giá thay đổi, khách cần lấy báo giá mới.
6. Mở Đơn hàng, xem lý do, tùy chọn và ghi chú rồi nhận hoặc từ chối. Đơn mới chỉ có nghĩa hệ thống đã ghi nhận. Từ chối cần lý do. Sau khi nhận, chọn bắt đầu làm, sẵn sàng giao và đã giao. Lịch sử lưu theo phiên bản. Màn hình đang mở cập nhật mỗi 5 giây ở trang tổng quan và đơn hàng, 15 giây ở các trang quản trị khác. Danh sách tối đa 200 đơn, ưu tiên đơn đang xử lý. Bộ lọc ngày dùng giờ lấy món. Số liệu hôm nay tính theo ngày tạo đơn tại Việt Nam.
7. Thanh toán luôn là chưa thanh toán. Giá trị đơn hoàn tất không phải số tiền thực thu. Chưa bật giao hàng, thu tiền, Zalo, iPOS hoặc gửi thông báo bên ngoài. Máy thử có các đơn giả lập và tài khoản QA đã khóa.

## Docker trên máy phát triển

Khách, quầy và admin dùng chung PostgreSQL tại cổng web 3100 trên máy này. Không mở cổng ra Internet.

Tại thư mục dự án, trên máy mới chạy `node scripts/setup-local.mjs` một lần. Với tệp .env.compose cũ, chạy `node scripts/setup-operations.mjs` để bổ sung hai khóa mà không ghi đè khóa hiện có.

~~~powershell
docker compose --env-file .env.compose up -d --build web
docker compose --env-file .env.compose ps -a
docker compose --env-file .env.compose logs --tail 60 web migrate
node scripts/backup-postgres.mjs local
~~~

Dịch vụ migrate thoát mã 0 khi hoàn tất. Khi cần dừng, thay `up -d --build web` bằng `stop`. Không dùng `down -v` vì sẽ xóa volume. Không thay mật khẩu database bằng cách tạo lại tệp môi trường trên volume cũ.

## Kiểm tra trước khi mở cho nhân viên

Chạy lần lượt lúc không ai chỉnh sửa hoặc nhận đơn thử. Các bài kiểm tra tạo đơn, tài khoản thử đã khóa và một ảnh mẫu, có thể thay đổi tạm thời lịch nhận đơn và ưu đãi. Khi bị gián đoạn hãy kiểm tra lại thiết lập. Ảnh chụp chứa thông tin trên màn hình, chỉ chạy với dữ liệu giả.

~~~powershell
node scripts/check-local-menu.mjs
node scripts/check-trial.mjs
node scripts/check-operations.mjs
node scripts/qa-admin.mjs
node scripts/qa-ordering.mjs
corepack pnpm test --pool=threads --maxWorkers=2 --testTimeout=30000
~~~

## Sao lưu và khôi phục

Bản sao dạng pg_dump custom nằm trong backups, đã loại trừ dữ liệu phiên admin. Tệp .partial chưa hoàn tất. Script kiểm tra mục lục qua pg_restore. Giữ bản sao thứ hai được bảo vệ ngoài máy chủ. Kiểm thử định kỳ trên database mới cùng cụm đã có các role. Không khôi phục chồng lên database đang chạy.

~~~powershell
$dc = @('compose','-p','navido-trial','--env-file','.env.compose','-f','compose.yaml','-f','compose.override.yaml')
$dump = Get-ChildItem backups/local-*.dump | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$testDb = 'restore_' + (Get-Date -Format yyyyMMddHHmmss)
docker @dc cp $dump.FullName db:/tmp/verify.dump
if ($LASTEXITCODE -ne 0) { throw 'Copy failed' }
docker @dc exec -T db createdb -U postgres $testDb
if ($LASTEXITCODE -ne 0) { throw 'Create failed' }
docker @dc exec -T db pg_restore -e -U postgres -d $testDb /tmp/verify.dump
if ($LASTEXITCODE -ne 0) { throw 'Restore failed' }
docker @dc exec -T db psql -U postgres -d $testDb -c 'select count(*) from navido.items; select count(*) from trial.orders; select count(*) from ops.accounts;'
~~~

## VPS và mở bán

Bộ compose.vps.yaml dùng website chỉ đọc, Caddy và volume chứng chỉ riêng. Chưa chạy trên VPS. Trên máy chủ mới, tạo .env.vps với hai mật khẩu PostgreSQL mới và NAVIDO_DOMAIN là tên miền thực, không có giao thức hoặc đường dẫn. Kiểm tra DNS, cổng 80/443, quyền đọc tệp môi trường, lưu trữ và bản sao lưu trước khi triển khai. Không dùng dữ liệu hoặc mật khẩu của máy thử.

~~~sh
docker compose -p navido-public --env-file .env.vps -f compose.yaml -f compose.vps.yaml config --quiet
docker compose -p navido-public --env-file .env.vps -f compose.yaml -f compose.vps.yaml up -d --build
docker compose -p navido-public --env-file .env.vps -f compose.yaml -f compose.vps.yaml ps
node scripts/backup-postgres.mjs vps
~~~

Trước khi mở đặt hàng thật, cần xác nhận lịch và giá từng cơ sở, quy trình nhận đơn, người phụ trách ca, phương thức thanh toán, điều kiện đối soát, cơ chế thông báo và xử lý khi mất kết nối. Xây dựng cấu hình production riêng cho đơn hàng và quản trị, kiểm tra xác thực, cookie HTTPS, quyền truy cập, sao lưu, bảo vệ dữ liệu khách, kiểm thử lỗi và chạy thử có giám sát tại một cơ sở. Không dùng ORDERING_MODE=test trên VPS. Giữ bản chỉ đọc làm phương án quay lại khi cần.
