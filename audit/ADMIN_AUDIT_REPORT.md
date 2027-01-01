# Quản trị và vận hành

**Owner** đăng nhập qua Chrome. Đã mở dashboard, đơn hàng, thực đơn, danh mục, thêm mới, chỉnh sửa, preview, chi nhánh, ưu đãi, nhân sự và đăng xuất. [Ảnh admin](evidence/screenshots/operations/) · [QA](evidence/logs/qa-admin.txt)

| Nghiệp vụ | Thao tác đã kiểm chứng | Kết quả |
|---|---|---|
| Đơn | Tìm đúng ticket từ khách, mở lịch sử, thay đổi qua 4 bước, kiểm tra khách và DB | PASS |
| Từ chối | Hai lần kiểm tra qua API với lý do QA, receipt rejected | PASS |
| Menu | Lọc chưa có ảnh, sửa và lưu, chặn giá âm, phát hiện phiên bản cũ | PASS |
| Danh mục, sản phẩm | Tạo qua API, đọc lại, cập nhật thứ tự 998, món nháp 12.000 ₫ | PASS |
| Ảnh | Từ chối tệp sai, upload WebP, xác minh menu và tải lại ảnh, phục hồi bản ghi | PASS |
| Chi nhánh | Tạm dừng, xác minh hết slot, chặn món sau báo giá và phục hồi | PASS |
| Ưu đãi | Tắt rồi kiểm tra thông báo menu EN, phục hồi | PASS |
| Nhân sự | Tạo manager Nam Quang và staff Hưng Phước, kiểm tra phạm vi, vô hiệu hóa, phiên cũ trả 401 | PASS |
| Xóa cứng sản phẩm, danh mục và tài khoản | Schema thao tác trial không cung cấp lệnh delete | NOT APPLICABLE |
| Danh sách lớn, lọc theo từng tổ hợp, mọi hộp xác nhận | Chưa đủ dữ liệu bao phủ | BLOCKED |

[API vận hành](evidence/extra.jsonl) · [Upload và khuyến mãi](evidence/logs/check-operations.txt) · [Đồng bộ khách](evidence/timed2.jsonl)

Ảnh chụp cuối DB có 15 đơn giả, 7 completed, 2 rejected, 6 received. Tất cả unpaid theo schema. Các đơn chờ gồm ca chỉ kiểm tra tạo đơn và khôi phục. Không có khoản thu thật. Dashboard và danh sách đơn làm mới mỗi 5 giây, giới hạn 200 bản ghi, xem NV-12. Quản lý kho ở đây là trạng thái chặn bán, chưa xác minh hệ thống định lượng nguyên liệu. Nhánh Supabase cũ được tách khỏi đánh giá giao diện trial.
