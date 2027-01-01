# Hành trình đặt món

**Hoàn tất 2/2 lượt đo từ trang chủ đến khi giao món.** Thời gian dưới đây là thao tác tự động đến lúc nhận mã đơn, có khoảng chờ trình duyệt. Đây không phải thời gian người thật hay tỷ lệ chuyển đổi của cửa hàng.

| Chrome | Đơn thử | Thời gian | Submit khi bấm đúp | Kết quả |
|---|---|---:|---:|---|
| 390×844 cảm ứng | NV-5928379C40BA | 11,616 s | 1 | Đã nhận món |
| 1440×900 | NV-218C1B16AC33 | 10,750 s | 1 | Đã nhận món |

1. Trang chủ giới thiệu cà phê rang tại quán và brunch. Nút Xem thực đơn đưa tới menu.
2. Chọn Egg Benedict 220.000 ₫ và Avocado Coffee 95.000 ₫. Giỏ ghi rõ giảm brunch 19.000 ₫, tổng **296.000 ₫**.
3. Mở giỏ, chọn nhận tại quán, Nam Quang 1, giờ nhận, tên và số điện thoại. Thanh toán tại quầy là mô phỏng.
4. Gửi đơn, nhận mã, đối chiếu từng món và tiền trong admin. Sau khi admin nhận, bắt đầu làm, sẵn sàng giao và đã giao, tab khách cập nhật đủ bốn lần.

[Nhật ký hai lượt](evidence/timed2.jsonl) · [Admin](evidence/screenshots/ticket-390.jpg) · [PostgreSQL](evidence/logs/db-final.txt)

## Tình huống bổ sung

- Script riêng đặt được đơn VI 390/1440, KO 390, EN 768. Hai đơn VI đi đến hoàn tất qua giao diện staff. [QA ordering](evidence/logs/qa-ordering.txt)
- Tìm kiếm trống kết quả, lọc Avocado, tăng giảm số lượng, xóa đến giỏ trống, Escape, refresh và cập nhật tab thứ hai đã được quan sát. [Giỏ](evidence/extra.jsonl)
- Café Latte phải chọn size. Thêm hai ly L giá 100.000 ₫ kèm ghi chú QA cho tổng 200.000 ₫. [Ảnh](evidence/screenshots/latte-cart.jpg)
- Điện thoại 123 bị chặn. Lỗi mặc định tiếng Anh khó đọc trên mobile NV-6. Sau khi tải lại checkout, món còn nhưng thông tin nhận phải nhập lại. Kiểm tra lại lần gửi trước nằm ở đầu form, dễ bỏ sót khi đang ở cuối trang. [Ảnh mất mạng](evidence/screenshots/extra-network.jpg)
- [Thử mất phản hồi](evidence/changes.jsonl) cho thấy đơn NV-1472B6F45834 được khôi phục qua recover 200 sau khi server trả 201. Xóa cookie phiên rồi tải lại nhận 404 và thông báo không tìm thấy đơn trong phiên. Đây là mô phỏng mất phiên, chưa đo timeout tự nhiên.
- Không có tài khoản khách, giao tận nơi, mã voucher nhập tay, thanh toán online hoặc thông báo ngoài app trong luồng trial. Không quy các mục này thành lỗi.
