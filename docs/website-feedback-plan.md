# NAVIDO · Kế hoạch sửa website

Ngày đối chiếu 28/12/2026 · [Báo cáo gốc trên ChatGPT](https://chatgpt.com/g/g-p-6b3240c3797c8191bead8cc995552a0d-navido/c/6b3238c6-2fec-83ec-aa26-42ec68a4371c) · [Bản local](http://127.0.0.1:3100/vi) · [Vận hành Docker](docker-plan.md)

Yêu cầu ban đầu là đánh giá từng trang từ góc nhìn khách hàng. Báo cáo trên Vercel bao phủ 7 tuyến × 3 ngôn ngữ trên desktop, thử giỏ hàng đến bước checkout và chưa gửi đơn. Mobile và hiệu năng vẫn cần đo. Bảng dưới ghi nhận hiện trạng trước khi sửa. Bản Docker local đã cập nhật Home, Menu, Roastery, About, Our Space và Visit trên VI/EN/KO. Chạy `node scripts/check-local-menu.mjs` để kiểm tra sau mỗi lần build.

## Đối chiếu phản hồi

| Góp ý trên Vercel | Bản PostgreSQL local | Quyết định |
| --- | --- | --- |
| Món thử, giá bất thường, trùng Hazelnut, ảnh thiếu hàng loạt | Dữ liệu nhập không có chuỗi TEST/MOCK. Cinnamon Café Latte 90.000đ, Avocado Coffee 95.000đ, một Hazelnut Café Latte 85.000đ. Kiểm tra HTTP đạt 117 món × 3 ngôn ngữ, 108 ảnh | Giữ giá theo bản in, gồm waffle kem 200.000đ. Không suy ra Vercel đã cập nhật |
| Thẻ đặt hàng rườm rà | Local đã có tìm kiếm và bộ lọc, còn thiếu nút thêm món và giỏ hàng | Bổ sung theo checklist bên dưới |
| Roastery có chữ nội bộ, giới thiệu nguồn hạt bằng đồ uống | Tái hiện cả hai trên /vi/roastery | Sửa ngay |
| Chỉ thấy Nam Quang | Đã thêm Hưng Phước 2 | Giữ đúng hai quán theo xác nhận của chủ quán |
| Giỏ hàng có thể thêm, sửa, xóa trên Vercel | /vi/basket và /vi/checkout trả 404, admin tắt có chủ đích | Tìm lại phiên bản mã nguồn Vercel trước khi ước lượng phần có thể tái sử dụng |

## Ảnh menu và giỏ hàng · Docker local 29/12/2026

Giỏ thử trên /menu lưu mã món, lựa chọn và số lượng trong trình duyệt. Khi tải lại, giá được tính từ menu hiện hành. Chưa có checkout hoặc gửi đơn. Đã rà 108 ảnh gốc, giữ nền thật và làm mềm khoảng trống. File glass-framing.json lưu mốc miệng, đáy và tâm cho 40 ảnh ly, tách. Chiều cao mục tiêu bằng 55% khung, đường đáy ở 85%. Cần đối chiếu trực quan trên desktop và mobile trước khi chốt ảnh.

- [x] **No Image**. Hiển thị đúng chữ “No Image” trong khung ảnh khi món thiếu ảnh hoặc ảnh tải lỗi. Kiểm tra cả 9 món đang thiếu ảnh trên thẻ món, chi tiết và giỏ hàng. Giữ nguyên kích thước khung và không dùng ảnh món khác.
- [ ] **Ảnh món tự nhiên**. Rà toàn bộ 108 ảnh hiện có và mọi ảnh bổ sung. Tách nền sạch hoặc giữ nền thật phù hợp. Giữ màu món, độ trong của ly, ánh sáng và bóng tiếp xúc tự nhiên. Loại bỏ viền trắng, nền thừa và chữ từ bản in.
- [ ] **Các ly cùng kích thước hiển thị**. Căn ly theo cùng chiều cao từ đáy đến miệng ly và cùng đường đáy trong mỗi kiểu thẻ. Điều chỉnh khoảng trống từng ảnh, giữ tỷ lệ gốc, không kéo méo hay cắt ống hút và phần trang trí. So sánh các ly cạnh nhau trên desktop và mobile.
- [x] **Add to Cart**. Thêm nút trên thẻ món và trong chi tiết. Cho phép thêm nhanh món đơn giản, yêu cầu chọn đủ tùy chọn bắt buộc trước khi thêm, cập nhật giá theo size và phụ phí. Vô hiệu hóa nút với món hết hàng.
- [x] **Cart**. Hiển thị biểu tượng giỏ hàng kèm số lượng trên desktop và mobile. Mở giỏ để xem món, tùy chọn, đơn giá, sửa số lượng, xóa món và kiểm tra tổng tiền. Kiểm tra cả giỏ trống và khi đổi ngôn ngữ VI/EN/KO. Tách việc thử giỏ hàng khỏi bước gửi đơn thật ở đợt 3.

## Thứ tự thực hiện đề xuất

### Đợt 1 · Nội dung và tìm món

- [x] **Roastery**. Gỡ chữ giữ chỗ và alt nội bộ trên VI/EN/KO. Dùng ảnh máy rang đã duyệt hoặc bỏ khối ảnh. Dùng 5 lựa chọn Hand Brew cho phần nguồn hạt với phương pháp sơ chế, mức rang và hương vị. Liên kết tới đúng nhóm. Giá 130.000đ là giá pha tay, chưa có giá bán túi hạt.
- [x] **Menu**. Giữ điều hướng 19 nhóm. Thêm tìm kiếm không phân biệt dấu, tên VI/EN/KO và bộ lọc cà phê, đồ uống khác, món ăn. Khi lọc, ẩn nhóm rỗng, cập nhật số lượng và có nút xóa lọc. Ưu tiên thẻ gọn có ảnh, tên và giá cơ bản. Mở chi tiết theo URL, dùng hộp thoại trên desktop và bảng trượt trên điện thoại. Hiển thị giá cuối theo size, dung tích, bánh nguyên ổ và phụ phí. Giữ vị trí cuộn, bộ lọc và tiêu điểm khi đóng.
- [ ] **Dữ liệu**. Theo [bảng đối chiếu bản in](print-menu.md), xin ảnh riêng cho 9 món và rà 20 món có mô tả tiếng Anh trống. Một số đã có tùy chọn thay cho mô tả. Duyệt tên, ghi chú nhóm, phụ phí và bản dịch từng ngôn ngữ. Không tự thêm thành phần, nhãn vegan hoặc bán chạy. Hiển thị “No Image” cho đến khi có ảnh đúng món.
- [x] **Home**. Đối chiếu ảnh hero hiện tại với phản hồi cũ. Dùng ảnh thật gắn đúng mã món cho 3 món signature, hiện giá từ DB và mở đúng chi tiết. Đưa hai nút Xem menu và Chỉ đường lên đầu. Giữ tông ấm, giảm khoảng trống, làm rõ trạng thái điều hướng và giữ đường dẫn khi đổi ngôn ngữ.

Nghiệm thu trên 360, 390, 768 và 1440 px. Thử tìm “ca phe”, “Coco-Cano”, tên Hàn và từ không có kết quả. Kiểm tra bàn phím, nút Back, ảnh lỗi, hết món, DB tạm mất kết nối. Đảm bảo không bị thanh cố định che nội dung. Chạy lại kiểm tra giá và ảnh theo [kế hoạch Docker](docker-plan.md). Khi thêm lọc hoặc phân trang, kiểm tra toàn bộ dữ liệu riêng với số thẻ đang hiển thị.

### Đợt 2 · Giúp khách đến đúng quán

- [x] **Visit, header, footer**. Dùng chung danh sách Hưng Phước 2 và Nam Quang 1, mỗi quán có điện thoại và đường dẫn Maps riêng. Nam Quang hiển thị trạng thái theo giờ Việt Nam.
- [ ] Xác nhận giờ Hưng Phước 2, giờ lễ, ghim bản đồ, ảnh mặt tiền, bãi xe và liên kết đặt món từng quán.
- [ ] **Our Space**. Nhóm ảnh theo chi nhánh và nhu cầu làm việc, gặp gỡ, thư giãn. Chỉ nêu Wi-Fi, ổ điện, sân ngoài khi đã xác nhận. Có xem ảnh lớn và link đến đúng quán.
- [ ] **About và Home**. Dùng câu chuyện thật, đội ngũ, quy trình rang và mốc phát triển. Chỉ thêm đánh giá có nguồn và quyền sử dụng. Kiểm tra độ tương phản, tốc độ ảnh và khoảng cách giữa các phần.

Nghiệm thu 6 trang hiện có × 3 ngôn ngữ, trên desktop và điện thoại thật. Lưu ảnh trước/sau và kết quả đo hiệu năng. Khách từ Home phải đến được món hoặc chỉ đường đúng chi nhánh trong hai thao tác sau khi chọn quán.

### Đợt 3 · Sau khi sẵn sàng vận hành

- [ ] Chuyển admin sang PostgreSQL riêng, kiểm tra phân quyền, cập nhật ảnh, lịch và tình trạng món theo chi nhánh. Xác minh cách nhận đơn với nhân viên và khả năng kết nối iPOS.
- [ ] Thử nhận tại quán trước. Chọn chi nhánh → tùy chỉnh → giỏ hàng → giờ nhận, thời gian chuẩn bị, thanh toán → xác nhận → mã và trạng thái đơn. Báo rõ chỉ nhận tại quán từ đầu, bỏ phí giao hàng 0đ. Chặn giờ không hợp lệ, tính lại giá phía server, chống gửi đơn trùng và thử thông báo nhân viên bằng đơn thử.
- [ ] Chỉ bật nút Đặt món, thanh giỏ hàng cố định và chính sách hủy sau khi thử trọn luồng. Để QR menu, bán hạt, voucher, combo, yêu thích, đặt lại, điểm thưởng, đặt bàn và đo chuyển đổi vào danh sách cân nhắc sau.
