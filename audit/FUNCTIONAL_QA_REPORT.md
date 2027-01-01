# QA chức năng

| Nhóm | Trạng thái | Căn cứ |
|---|---|---|
| 43 URL và trạng thái HTML, 258 ảnh | PASS về render | [Inventory](ROUTE_INVENTORY.md) |
| Menu chỉ đọc PostgreSQL | PASS | [117 món × 3 ngôn ngữ, 108 ảnh](evidence/logs/local2.txt) |
| Liên kết nội bộ | PASS HTTP 200 trên 34 đường dẫn cùng origin thu được ngoài admin | [Dữ liệu](evidence/links2.jsonl) |
| Deep link | PASS | #item-row-2-signature mở dialog cả 3 locale, #item-missing không mở |
| Giỏ hàng, ghi chú, biến thể | PASS | [Giỏ](evidence/extra.jsonl), [size L](evidence/links2.jsonl) |
| Checkout và quản trị | PASS luồng thử | [Đơn](evidence/timed2.jsonl), [admin](ADMIN_AUDIT_REPORT.md) |
| Món đổi giá hoặc hết hàng, khôi phục mất phản hồi | PASS | [HTTP 409, 201 và recover 200](evidence/changes.jsonl) |
| Sai định dạng mã đơn | FAIL | [422 lặp](evidence/verify.jsonl), NV-3 |
| Trang không tồn tại | PASS HTTP, FAIL bản địa hóa | [404](evidence/screenshots/vi_404-375.jpg), NV-11 |
| URL chỉnh sửa món sai | PASS thông báo trong trang 200 | [Ảnh](evidence/screenshots/admin_menu_invalid-375.jpg) |

Lần scan nhanh có lỗi ERR_ABORTED khi gọi Forward ngay sau commit. [Lượt độc lập](evidence/navigation.jsonl) chờ load, reload, điều hướng sang robots, Back rồi Forward thành công cho cả 43 trường hợp. Lượt này xác minh URL và HTTP. Đơn cũ mở ở context mới không thừa hưởng cookie khách. GET endpoint chỉ hỗ trợ POST trả 405, phiên staff ẩn danh trả 401 và trang sai trả 404 là tình huống dự kiến. Các lỗi request ghi theo thời điểm chuyển trang trong [errors](evidence/errors.jsonl) không tự động được tính là bug. Chưa kiểm tra đích ngoài hệ thống hoặc mọi tổ hợp control trên từng viewport.
