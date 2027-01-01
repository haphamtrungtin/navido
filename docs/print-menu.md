# Menu NAVIDO dùng cho PostgreSQL riêng

Mỗi món trong [dữ liệu nhập](../src/features/menu/data/print-menu.json) có trường `source`. Tiền tính bằng đồng, giá lựa chọn là phần cộng thêm vào giá cơ bản. Thông tin chung theo nhóm nằm trong [print-notes.json](../src/features/menu/data/print-notes.json). Bản HTML ở thư mục gốc chỉ là bản xem trước tĩnh dùng đường dẫn ảnh tương đối.

| Mã | Tài liệu | SHA-256 |
| --- | --- | --- |
| b | new-brunch-print.pdf, 22 trang | 97FF30911F879527046EAE9601B27FE79E50FB7C6D8AE3BD779AD9169237B181 |
| d | menu - resize.pdf, 25 trang | D1A9127B16A209E760B2BDCCF34C229E30F54BC7E156359891671A5E9EAD80F2 |

Số theo sau mã là số trang PDF, tính từ 1. Đã đối chiếu thêm thư mục PNG brunch và JPEG đồ uống. Bản gốc nằm ngoài repository.

- 69 món từ menu đồ uống, gồm trà, cà phê pha tay và cold brew cô đặc. 48 món từ brunch gồm cả bánh. Các món trùng tại d16–17 được gộp. Ice Cream Waffle dùng 200.000đ theo xác nhận của chủ quán ở b19, thay cho 195.000đ tại d17.
- Strawberry Banana Croffle tại d17 trùng Banana Strawberry Croffle ở b3. Dùng tên và mô tả ở b3. Tiramisu dùng thêm mô tả từ new-brunch_tiramisu.png. Ảnh Plain Croissant lấy từ new-brunch_dessert 2.png.
- d21–22 mô tả cùng 5 loại hạt. Giá 130.000đ là giá pha tay, chưa có giá bán hạt theo túi. d25 bổ sung dung tích Americano, Big Latte và phụ phí. d24 cung cấp hướng dẫn pha và bảo quản.
- Giá đã bao gồm VAT. Ưu đãi brunch chỉ hiển thị thông tin. Một số món có biểu tượng vegan nhưng thành phần ghi trứng, bơ, cream cheese hoặc Parmesan. Chưa gắn nhãn thuần chay. Mô tả matcha dùng thông tin nguyên liệu, bỏ lời quảng cáo sức khỏe.
- Nếu thiếu bản dịch, giữ nguyên tên và mô tả gốc. Khi không có mô tả riêng, trường mô tả để trống. Ảnh gồm 93 WebP từ tài liệu mới và 15 ảnh từ kho NAVIDO. Còn thiếu ảnh riêng cho Espresso con Panna, Vietnamese Black Coffee, Grilled Chicken Green Salad, Grilled Prawn Green Salad và 5 lựa chọn pha tay.
- Ảnh và tên món lấy từ tài liệu cửa hàng. Bản nhập chỉ dùng cho database mới, không đồng bộ Supabase hoặc thay đổi dữ liệu cửa hàng cũ.
