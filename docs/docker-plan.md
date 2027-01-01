# NAVIDO · Chạy và quản lý Docker

Ngày 28/12/2026 · Phạm vi hiện tại là máy Windows local. Chưa triển khai VPS. [Kế hoạch website](website-feedback-plan.md)

## Dùng ngay

Mở Docker Desktop. Trong Containers, chọn dự án `navido-trial`. Có thể mở Logs của từng dịch vụ hoặc Start/Stop cả dự án. Nếu đổi mã nguồn, dùng lệnh build bên dưới. Chạy PowerShell tại thư mục dự án.

| Việc cần làm | Lệnh |
| --- | --- |
| Xem trạng thái | `docker compose --env-file .env.compose ps -a` |
| Khởi động lại sau khi đã stop | `docker compose --env-file .env.compose start` |
| Tạo container còn thiếu hoặc cập nhật cấu hình | `docker compose --env-file .env.compose up -d` |
| Cập nhật code, ảnh hoặc nội dung đóng gói | `docker compose --env-file .env.compose up -d --build web` |
| Theo dõi log, Ctrl+C để thoát | `docker compose --env-file .env.compose logs --tail 100 -f web db` |
| Khởi động lại riêng web | `docker compose --env-file .env.compose restart web` |
| Kiểm tra menu với Node 24 và dependencies đã cài | `node scripts/check-local-menu.mjs` |
| Dừng và giữ dữ liệu | `docker compose --env-file .env.compose stop` |

Máy hiện tại đã có `.env.compose`. Chỉ trên máy mới chưa có file, chạy `node scripts/setup-local.mjs` một lần rồi `docker compose --env-file .env.compose up -d --build`. Giữ mật khẩu ngoài Git. Tránh tạo lại mật khẩu khi dùng volume cũ.

Kết quả mong đợi là db healthy, web running, [menu](http://127.0.0.1:3100/vi/menu) có món. Kiểm tra ngày 28/12 đạt 117 món mỗi ngôn ngữ và 108 ảnh. Trang quản trị tại /admin/login, quầy tại /vi/staff. Chỉ dùng cổng 3100 trên loopback.

## Việc cần làm theo thứ tự

1. **Bảo vệ dữ liệu trước lần sửa tiếp theo.** Giữ volume `navido-trial_database`. Không dùng `down -v`, xóa volume hay chạy lại init để sửa giá. Lưu bản dump ngoài repo, kèm phiên bản mã nguồn, ảnh, dữ liệu JSON và thông tin cấu hình được bảo vệ. Đặt lịch hằng ngày và trước mỗi lần thay đổi DB. Đề xuất giữ 7 bản ngày và 4 bản tuần, có một bản ngoài máy.
2. **Thử khôi phục.** Tạo PostgreSQL 17 thử nghiệm với volume mới, có đủ role ứng dụng và database trống. Không chạy init seed vào DB phục hồi. Dùng pg_restore với --exit-on-error, kiểm tra quyền chỉ đọc, view navido.public_menu, số nhóm, số món, giá và ảnh qua web thử trên cổng khác. Ghi thời gian phục hồi. Chỉ coi backup dùng được sau lần thử thành công.
3. **Cập nhật menu có kiểm soát.** Init chỉ chạy khi volume trống. Sửa print-menu.json hoặc build lại web sẽ không cập nhật DB đã tồn tại. Viết công cụ so sánh theo ID, in chênh lệch trước, kiểm tra trùng, ảnh thiếu, giá và tùy chọn. Dùng tài khoản ghi riêng và giao dịch có phiên bản, không tự xóa món ngoài danh sách. Cập nhật bản nguồn cùng đợt. Kiểm tra lại cả ba ngôn ngữ và chạy thử hai lần để bảo đảm không sinh bản ghi trùng.
4. **Giám sát và xử lý lỗi.** Hiện DB có healthcheck. Bổ sung kiểm tra web đọc được menu, giới hạn log, cảnh báo dung lượng và chính sách khởi động lại cho VPS. Nếu web 200 nhưng không có món, xem log db và web, kiểm tra quyền view và dữ liệu trước khi rebuild. Nếu sai ảnh, kiểm tra tệp public và danh sách ảnh hợp lệ. Gắn phiên bản image để quay lại bản trước. Nếu dữ liệu sai, dùng migration đảo hoặc khôi phục vào DB riêng rồi kiểm tra trước khi chuyển kết nối.
5. **VPS sau khi có máy.** Chuẩn bị cấu hình riêng, domain, HTTPS qua reverse proxy, mật khẩu riêng, backup ngoài VPS và giám sát. Thử phục hồi từ local sang staging, kiểm tra menu, ảnh, đường dẫn, quyền DB và admin tắt. Duyệt rồi mới chuyển DNS. Giữ bản cũ để quay lại khi có lỗi.

## Mẫu sao lưu thủ công đề xuất

Đây là quy trình dự kiến, chưa chạy sao lưu hoặc phục hồi trong lần lập kế hoạch. Lệnh tạo file trong container trước khi chép ra máy để tránh lỗi dữ liệu nhị phân trên Windows PowerShell.

```powershell
$folder = Join-Path $HOME 'NavidoBackups'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$file = 'navido-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.dump'
docker compose --env-file .env.compose exec -T db pg_dump -U postgres -d navido -Fc -f "/tmp/$file"
if ($LASTEXITCODE -ne 0) { throw 'Dump failed' }
docker compose --env-file .env.compose exec -T db pg_restore --list "/tmp/$file"
if ($LASTEXITCODE -ne 0) { throw 'Invalid archive' }
docker compose --env-file .env.compose cp "db:/tmp/$file" (Join-Path $folder $file)
if ($LASTEXITCODE -ne 0) { throw 'Copy failed' }
Get-FileHash (Join-Path $folder $file)
```

Khi tự động hóa, dọn bản tạm trong container sau khi kiểm tra bản chép. Danh sách archive chỉ xác minh đọc được mục lục. Chưa thay thế bước thử phục hồi.
