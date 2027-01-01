# NAVIDO · Phase 3 — Kế hoạch kỹ thuật đặt món

29/12/2026 · Bản trình duyệt trước triển khai · [Nghiên cứu và wireframe](index.html) · [Ảnh đối chiếu](screens/)

## 1. Phạm vi và quyết định

Ưu tiên khách vãng lai nhận tại quán. Giữ Next.js App Router, TypeScript, Tailwind, next-intl, Zod, postgres.js và PostgreSQL 17 trong Docker Compose. Giữ menu công khai hoạt động khi đặt món bị tắt. Website điều phối đơn theo chi nhánh, có thể chạy độc lập với iPOS và Zalo. Chưa bật thanh toán, SMS, giao hàng hoặc bất kỳ dịch vụ trả phí nào.

**Đề nghị duyệt trước mắt** chỉ mở bước 4.1 về menu và ảnh. Mỗi bước tiếp theo có bản chạy local, bằng chứng và điểm duyệt riêng. Có thể làm 4.1–4.4 trong chế độ giỏ thử trong lúc chờ quy định vận hành. Từ 4.5 dùng dữ liệu thử, không nhận đơn khách cho đến khi nghiệm thu vận hành.

### Căn cứ đã kiểm tra

- Truy vấn chỉ đọc PostgreSQL local xác nhận 117 món công khai, 19 nhóm, 108 ảnh, 117 món đang khả dụng toàn menu. Trong 33 món có cấu hình, dữ liệu nguồn có 30 món bắt buộc và 3 món chỉ có phần thêm. Trạng thái chung không chứng minh khả dụng theo chi nhánh.
- Schema navido có categories, items và view public_menu. navido_reader chỉ có SELECT trên view. deploy/init.sql nhập dữ liệu khi khởi tạo volume mới. Sửa seed hoặc build lại web không cập nhật volume đang chạy.
- src/features/menu/repository/postgres.ts có pool đọc. published-menu-repository.ts chọn backend theo MENU_BACKEND. Không dùng bản đọc cache của trang để quyết định giá lúc ghi đơn.
- src/features/catalog/extensions/schemas.ts đã có OptionGroupsSchema và OrderSettingsSchema. View local chưa trả orderSettings, cấu hình lịch hiện có chưa theo từng quán. src/lib/stores.ts định danh hung-phuoc và nam-quang. Chưa có giờ Hưng Phước 2. Giờ mở cửa Nam Quang 1 chưa phải lịch nhận đơn.
- src/proxy.ts chặn /admin và /api/admin khi chạy PostgreSQL. Các tuyến /api khác nằm ngoài matcher i18n. Không mở lại admin Supabase để xử lý đơn. Giữ kế hoạch chuyển admin riêng.
- MenuBrowser sở hữu tìm kiếm, bộ lọc, lịch sử và chi tiết theo #item-… . useCart trong menu-cart.tsx đọc navido.cart.v1. restore hiện bỏ dòng không hợp lệ, change xóa ở số lượng 0. LanguageSwitcher chỉ chuyển pathname. MobileNavigation đã có thanh cố định ở đáy.
- Hiện có tuyên bố giảm 20% một đồ uống trên mỗi món brunch trong trang menu và ghi chú nhóm. Giỏ chưa tính ưu đãi. Cần kiểm tra cả hai nguồn khi chốt chính sách online. [Ảnh hiện trạng](screens/nav-m-combo.jpg)

## 2. Kiến trúc đề xuất

~~~text
/[locale]/menu → thêm nhanh hoặc tùy chỉnh ⇄ giỏ dùng chung
                       ↓
/[locale]/checkout → báo giá → gửi yêu cầu có khóa chống trùng
                       ↓
Next.js Route Handlers → dịch vụ đặt món → PostgreSQL
                                            ├─ đơn + dòng món + lịch sử
                                            └─ sự kiện cần thông báo
                       ↓
/[locale]/orders/[reference] ← trạng thái ← nhân viên đúng chi nhánh
                                            └─ kênh bổ sung đã duyệt sau
~~~

- Giao diện dùng React context và reducer. Tách trạng thái giỏ khỏi tìm kiếm, lịch sử URL và hộp thoại. Chỉ gắn provider cho nhóm route đặt món khi cần chia sẻ xuyên trang. Đề xuất dùng layout [locale] hiện có với provider nhỏ, không nạp menu từ DB vào toàn bộ layout. Giữ header, footer và trang SEO là server-rendered. Giỏ nằm trong menu và checkout, không thêm route /cart.
- Một bộ hàm thuần cho kiểm tra modifier, giá dòng và tổng giỏ. Cả client và server dùng cùng quy tắc. Server lấy dữ liệu mới để chốt. Giao diện chỉ hiển thị ước tính cho đến khi báo giá hợp lệ.
- Giữ pool đọc menu hiện tại. Pool ghi riêng chỉ khởi tạo phía server khi bật tính năng. Không cấp quyền ghi cho navido_reader. Dùng giao dịch PostgreSQL cho bước xác thực cuối, ghi đơn và lưu sự kiện. Không gọi dịch vụ ngoài trong giao dịch.
- Menu không phụ thuộc hàng đợi hoặc dịch vụ thông báo. Danh sách đơn nhân viên đọc từ PostgreSQL theo quyền chi nhánh. Cập nhật định kỳ trong MVP, hiển thị mất kết nối và thời điểm đồng bộ cuối. Kênh ngoài chỉ bổ sung sau khi được duyệt.

## 3. Mô hình dữ liệu và trạng thái

### Menu, cấu hình và giỏ

| Đối tượng | Trường chính và hành vi |
|---|---|
| DisplayMenuItem | Giữ id, categoryId, name, description, imageUrl, priceVnd, isAvailable, optionGroups. Dùng nhãn Signature theo danh mục. Không tự tạo bestseller. |
| OptionGroup | Giữ id, tên VI/EN/KO, active, minSelections, maxSelections, thứ tự và choices. Choice có id, tên, active, phụ phí VND. Bổ sung lựa chọn mặc định tùy chọn nếu cửa hàng cung cấp, kiểm tra giới hạn. Không tự sinh nóng/lạnh, sữa, đường, đá hoặc topping. |
| CartLine v2 | itemId, lựa chọn theo cặp groupId và choiceId, quantity nguyên dương, note tùy chọn. Khóa gộp gồm mã món, bộ cặp đã sắp thứ tự và ghi chú đã bỏ khoảng trắng đầu cuối. Không gộp khác ghi chú. |
| CartState | version, storeId có thể trống trước checkout, lines, tình trạng khôi phục và lưu. Các dòng cần xử lý có lý do riêng. Tổng và số lượng được tính từ trạng thái, không lưu như giá chính thức. |
| CheckoutDraft | Chi nhánh, giờ nhận, thông tin người nhận, ghi chú toàn đơn và phương thức được phép. Tách thông tin liên hệ khỏi giỏ lâu dài. Chỉ giữ trong phiên cần thiết, không đưa vào URL, log hoặc phân tích hành vi. |
| Quote | Chi nhánh, khung giờ, phiên bản dữ liệu, hạn hiệu lực, giá từng dòng, mức giảm từng dòng, tạm tính, tổng, cảnh báo thay đổi. Không hiển thị phí giao hàng cho pickup. |

**Chuyển giỏ.** Khôi phục v2 sau hydration. Nếu chưa có v2, đọc v1 và chuyển id, picks, quantity sang kiểu mới. Không ghi giỏ rỗng trước khi khôi phục. Chỉ đánh dấu chuyển xong sau khi lưu thành công, không nhập lại v1 sau khi xóa giỏ. Giữ bản cũ cho rollback có kiểm soát. Nếu không lưu được, tiếp tục trong bộ nhớ và cảnh báo. Khi menu thay đổi, giữ dòng lỗi để khách sửa hoặc xóa. Nếu nhiều tab thay đổi, phát hiện bản cũ và yêu cầu đồng bộ trước khi gửi. Không lưu tên, số điện thoại hoặc dữ liệu trả tiền trong localStorage. Nhắc khách không ghi dữ liệu riêng vào ghi chú món.

**Tương tác.** Cấu hình nút Thêm, Chọn size hoặc Tùy chọn theo dữ liệu. Khóa ngắn theo lần kích hoạt ở nút thêm, tránh nhấp kép, vẫn cho phép tăng chủ ý bằng dấu cộng. Sửa dòng dùng lại bảng chọn, hủy không thay đổi. Giảm dừng ở 1, xóa riêng có hoàn tác. Đang sửa giữ focus, bộ lọc và neo. Không mở hai dialog đồng thời. Chuyển ngôn ngữ giữ giỏ và mã đơn, không đưa thông tin cá nhân vào query string.

### Các bảng PostgreSQL đề xuất

| Bảng thuộc schema navido | Mục đích và ràng buộc |
|---|---|
| stores, store_order_settings | Dùng đúng hai ID hiện có. Lịch nhận từng ngày, múi giờ Asia/Ho_Chi_Minh, thời gian chuẩn bị, giờ chốt, tạm dừng, ngày ngoại lệ, phương thức được duyệt. Khởi tạo tắt nhận đơn. |
| store_item_overrides | Khóa ghép store_id, item_id. Khác biệt tình trạng bán hoặc giá theo quán khi được xác nhận. Không dùng cấu hình để bán lại món chưa công khai. |
| orders | ID nội bộ, public_reference duy nhất, guest_session_id, store_id, pickup_at, thông tin liên hệ, ghi chú, locale, status, payment_method, payment_status, subtotal_vnd, discount_vnd, total_vnd, version, thời điểm tạo và thay đổi. |
| order_lines | order_id, mã món, tên và lựa chọn tại thời điểm mua, đơn giá cơ bản, phụ phí, số lượng, giảm giá, thành tiền, ghi chú. Không xóa lịch sử khi đổi menu. |
| order_events | order_id, trạng thái trước và sau, lý do, người thực hiện, thời gian. Dùng kiểm tra tranh chấp và truy vết. |
| order_requests | Duy nhất theo phiên khách và idempotency_key. Lưu dấu nhận dạng nội dung chuẩn hóa, order_id và kết quả. Không lưu lại bản sao dữ liệu liên hệ trong log yêu cầu. |
| notification_outbox | event_id, store_id, order_id, kênh, số lần thử, lần thử kế tiếp, lỗi cuối đã lọc và thời điểm gửi. Ràng buộc duy nhất theo sự kiện và kênh. |
| staff_store_access | Ánh xạ người dùng nhân viên đã xác thực sang chi nhánh và quyền. Chỉ tạo sau khi chốt giải pháp đăng nhập. Không dùng mã quán hoặc đường dẫn bí mật thay xác thực. |

Tiền là số nguyên VND, kiểm tra giới hạn an toàn, số lượng và tổng không âm ở cả schema và DB. Tổng pickup bằng tổng các dòng trước giảm trừ giảm giá. Chỉ xây quy tắc ưu đãi sau khi quán duyệt món hợp lệ, cách ghép nhiều cặp, phụ phí, làm tròn và cộng dồn. Nếu ưu đãi không áp dụng online, ghi rõ phạm vi ở cả menu và checkout.

**Trạng thái đơn.** received → accepted → preparing → ready → completed. Từ received có nhánh rejected kèm lý do. Chính sách hủy và thời hạn chờ cần duyệt trước khi bổ sung trạng thái khác. Chỉ hiển thị received sau commit, không tự nhận thay nhân viên. Chỉ hiển thị thời gian dự kiến khi có căn cứ.

**Trạng thái tiền.** Tách khỏi trạng thái đơn. Nếu duyệt trả tại quán, khởi tạo unpaid. Chỉ chuyển paid khi có xác nhận thu tiền từ người có quyền hoặc xác minh giao dịch từ nhà cung cấp đã duyệt. Đơn hoàn tất không tự suy ra đã thanh toán.

## 4. Hợp đồng API dự kiến

Dùng Route Handlers trong src/app/api. Đường dẫn API không có locale. Trang khách giữ tiền tố vi, en, ko. Dùng mã lỗi ổn định để dịch bằng next-intl. Không chia sẻ cache cho checkout, đơn và dữ liệu nhân viên. Trang riêng tư có noindex và không vào sitemap. Mọi kiểm tra quyền thực hiện trong dịch vụ phía server vì proxy không bảo vệ các route mới.

| Endpoint | Dữ liệu và kết quả |
|---|---|
| GET /api/ordering/stores | Danh sách quán, có nhận đơn hay không, lý do và phương thức khả dụng. Không gửi chi tiết nội bộ. |
| GET /api/ordering/stores/[storeId]/slots | Ngày nhận tại địa phương → giờ nhận hợp lệ, lịch ngoại lệ, trạng thái tạm dừng. Không giữ chỗ ngầm. |
| POST /api/ordering/quote | storeId, pickupAt, lines → quote hoặc lỗi theo từng dòng. Thiết lập phiên khách ẩn danh trước lần gửi đơn. |
| POST /api/ordering/orders | Idempotency-Key, thông tin nhận, lines, phương thức, mã báo giá và phiên bản mong đợi → 201 với mã đơn. Gửi lại cùng khóa và nội dung trả đơn cũ. |
| GET /api/ordering/orders/[reference] | Yêu cầu phiên khách sở hữu đơn. Tóm tắt, trạng thái quán và thanh toán, giờ dự kiến nếu có và số liên hệ. Không tra được chỉ bằng mã hiển thị. |
| GET /api/staff/orders | Phiên nhân viên và quyền theo chi nhánh. Lọc trạng thái, phân trang và đồng bộ thay đổi. |
| POST /api/staff/orders/[id]/transitions | Phiên nhân viên, version, trạng thái đích và lý do nếu từ chối. Chặn chuyển sai trạng thái hoặc khác quán. |
| POST /api/staff/orders/[id]/payments | Chỉ mở khi được duyệt thu tại quán. Quyền thu tiền, số tiền, mã xác nhận duy nhất và lịch sử riêng. |

**Quy trình gửi đơn**

1. Kiểm tra nguồn yêu cầu, phiên, kích thước payload, giới hạn tần suất và schema nghiêm ngặt. Không tin giá, khả dụng, chi nhánh hoặc trạng thái do trình duyệt khai báo. Giới hạn ghi chú và số lượng phải được chốt.
2. Tạo một khóa ngẫu nhiên cho ý định gửi. Giữ khóa qua retry hoặc reload khi chưa rõ kết quả. Server đặt ràng buộc duy nhất trong giao dịch. Cùng khóa khác nội dung trả 409. Nếu đã ghi thành công thì trả lại kết quả trước khi đánh giá lại báo giá đã hết hạn.
3. Đọc và khóa nhất quán dữ liệu liên quan trong giao dịch, kiểm tra giờ địa phương, chi nhánh, món, lựa chọn, giá và ưu đãi. Nếu có giới hạn công suất đã duyệt, kiểm tra và giữ suất trong cùng giao dịch. Nếu thay đổi, trả 409 với dữ liệu mới và yêu cầu duyệt lại.
4. Lưu đơn, dòng món, sự kiện received, kết quả chống trùng và thông báo cần gửi cùng giao dịch. Chỉ sau commit mới xác nhận. Xóa đúng phần giỏ đã gửi, không xóa món vừa thêm ở tab khác. Lỗi chưa rõ kết quả thì tra lại hoặc gửi lại cùng khóa.
5. Nhân viên đăng nhập, thấy đúng quán, xác nhận hoặc từ chối. Nếu hai người cùng xử lý, kiểm tra version để chỉ một chuyển trạng thái thành công. Khi thông báo lỗi, thử lại có giới hạn và hiển thị cảnh báo. Không tạo lại đơn. Không gửi dữ liệu khách vào nhóm chat.

Các mã lỗi chính gồm 422 cho dữ liệu không hợp lệ, 409 cho xung đột, 401/403 cho quyền nhân viên, 404 cho đơn khách không sở hữu, 429 cho giới hạn và 503 cho dịch vụ gián đoạn. Dùng cookie phiên bảo vệ phía server, HttpOnly, SameSite, Secure trên HTTPS. Cần thống nhất thời hạn phiên, cách hỗ trợ khách mất phiên và quy định lưu, xóa dữ liệu trước go-live.

## 5. Bản đồ file và công thực hiện

Các đường dẫn dưới đây là đề xuất. M viết tắt src/features/menu, O viết tắt src/features/ordering. Mỗi bước bao gồm chỉnh giao diện, test tính năng, ảnh desktop/mobile và một vòng sửa. Đơn vị là ngày công kỹ thuật của một người quen dự án, không phải thời gian lịch cam kết.

| Bước | Sửa hoặc tạo | Kết quả nghiệm thu | Ngày công |
|---|---|---|---:|
| 4.1 Menu và ảnh | Sửa src/app/[locale]/menu/page.tsx, M/components/{menu-browser,category-navigation,menu-category,menu-item-row,menu-item-image}.tsx, glass-framing.json và messages/{vi,en,ko}.json. Giữ ảnh gốc. | Gọn phần đầu và bộ lọc, tên/giá món đầu thấy ở 390×844. Giữ 117 món và link sâu. So 40 ảnh ly, bỏ viền nền thừa, 9 No Image, không kéo méo. | 2–3 |
| 4.2 Tùy chỉnh | Tách M/components/product-customizer.tsx và quantity-selector.tsx từ add-item.tsx. Sửa M/domain/cart.ts và tests/unit/cart.test.ts. Chỉ đổi schemas.ts nếu có mặc định đã duyệt. | 30 món bắt buộc, 3 món tùy chọn. Chọn đúng, nút cố định, giá nhất quán, số lượng, ghi chú và focus. | 2–3 |
| 4.3 Phản hồi thêm | Sửa add-item.tsx, menu-browser.tsx, tạo M/components/cart-feedback.tsx, bổ sung tests/components/menu-browser.test.tsx. | 84 món thêm nhanh, thông báo đọc được, không tự mở giỏ, nhấp kép một lần, vẫn giữ neo và vị trí. | 1–1,5 |
| 4.4 Quản lý giỏ | Sửa menu-cart.tsx, M/domain/cart.ts, src/app/[locale]/layout.tsx, src/components/layout/mobile-navigation.tsx. Tạo M/components/{cart-provider,cart-line,cart-bar}.tsx và M/domain/cart-storage.ts. | Drawer và mobile sheet. Sửa, gộp, hoàn tác, giỏ rỗng, lỗi lưu, giá đổi, v1 → v2. Không có hai thanh đáy chồng nhau. | 2–3 |
| 4.5 Giá, quán và checkout | Tạo deploy/migrations/, O/domain/{schemas,pricing,availability}.ts, O/server/{db,quote}.ts, API stores/slots/quote, src/app/[locale]/checkout/page.tsx, O/components/{checkout-form,order-summary,store-selector}.tsx. Sửa compose.yaml, .env.example, scripts/setup-local.mjs. | Chọn quán, giờ, thông tin và phương thức được phép. Kiểm tra phía server. Chưa gửi khi thiếu cấu hình. | 4–6 |
| 4.6 Lưu và xác nhận | Tạo O/server/orders.ts, API orders, src/app/[locale]/orders/[reference]/page.tsx, O/components/order-confirmation.tsx, migration đơn và outbox. | Một ý định chỉ tạo một đơn. Có mã, đúng tổng, quán, liên hệ và trạng thái. Không lộ đơn khác. | 3–5 |
| 4.7 Tiếp nhận tại quán | Tạo src/app/staff/orders/page.tsx, src/app/api/staff/orders/, O/server/{staff-access,transitions,notifications}.ts. Điều chỉnh Compose nếu cần worker. | Đăng nhập, phân quyền, cảnh báo và xử lý đúng quán. Thử mất kết nối, từ chối, cạnh tranh nhân viên và không nhận trùng. | 4–6 |
| 5 Kiểm định tổng | Bổ sung tests/unit, tests/components, tests/integration, tests/e2e/ordering.spec.ts, scripts/check-local-menu.mjs và tài liệu vận hành. | Kiểm thử xuyên suốt trên DB riêng, hồi quy, khả năng tiếp cận, hiệu năng và phục hồi. | 2–3 |

**Ước lượng.** Menu đến giỏ 7–10,5 ngày công. Checkout đến vận hành 11–17 ngày công. Kiểm định 2–3 ngày công. Tổng 20–30,5 ngày công. Giả định có giải pháp đăng nhập nhân viên được duyệt, một chính sách ưu đãi đơn giản và không chụp lại ảnh. Chưa tính thời gian chờ duyệt, chỉnh ảnh thủ công hàng loạt, xây hệ thống tài khoản từ đầu, vận hành VPS, giao hàng, tích hợp iPOS/Zalo hoặc cổng trả tiền. Ước lượng lại khi chốt phạm vi.

## 6. Docker, kiểm thử và phục hồi

- Thêm migration có số phiên bản, sổ theo dõi và khóa chạy một lần. Dùng cùng migration cho volume mới sau init và volume đang có. Tạo role ghi tối thiểu riêng, không dùng tài khoản postgres cho web. Không ghi mật khẩu vào repo. Không dùng down -v. Test nâng cấp trên bản sao, sao lưu và thử phục hồi trước khi áp dụng dữ liệu thật.
- Đề xuất cờ server ORDERING_MODE với preview mặc định, test chỉ trỏ DB thử, live tắt đến khi duyệt. Khi dừng nhận chỉ chặn báo giá và đơn mới, giữ tra cứu, xử lý đơn còn mở và đối soát. Không rollback bằng cách xóa dữ liệu đơn. Giữ cổng PostgreSQL nội bộ và web local tại 127.0.0.1:3100.
- Sau mỗi tính năng chạy typecheck, lint, Vitest theo phạm vi, build Docker, kiểm tra HTTP bằng scripts/check-local-menu.mjs và thử bằng trình duyệt trên local. Lưu ảnh trước/sau từng bước trong thư mục riêng, không ghi đè bộ ảnh nghiên cứu. Báo kết quả, sai lệch, sửa lỗi rồi dừng chờ duyệt.
- Kiểm tra 360, 390, 768 và 1440px ở VI/EN/KO. Có bài test bàn phím, focus, Esc, phóng to, thông báo cho trình đọc màn hình, giảm chuyển động. So kích thước ảnh tải và dịch chuyển layout với cùng thiết bị. Không chấp nhận làm chậm trang khác do đưa dữ liệu menu vào layout.
- Tình huống chuẩn gồm Latte S 80.000đ, L 100.000đ, hai L 200.000đ, Waffle 200.000đ cộng Mango 20.000đ, Carrot Cake nguyên chiếc 750.000đ. Kiểm tra các nhóm đã xuất bản, giới hạn, tùy chọn tắt, nạp lại và đổi ngôn ngữ. Ưu đãi brunch chỉ lập kỳ vọng sau khi chốt.
- Test giao dịch bằng PostgreSQL thử biệt lập. Gửi đồng thời hai yêu cầu cùng khóa, mất mạng sau commit, thay đổi giá ngay trước gửi, chi nhánh tạm dừng, phiên sai quán, nhân viên xử lý trùng, thông báo lỗi. Không dùng đơn thật, người nhận thật hoặc thanh toán thật.

## 7. Tích hợp và điểm cần duyệt

| Hạng mục | Cần quyết định | Khi chưa có câu trả lời |
|---|---|---|
| Chi nhánh | Quán thí điểm, lịch nhận, thời gian chuẩn bị, giới hạn suất, giá và món theo điểm | Cho xem menu, chưa mở nhận đơn |
| Brunch | Online có giảm 20% không, cách ghép nhiều cặp, món và phụ phí hợp lệ | Không tự áp dụng hoặc tự loại bỏ ưu đãi, chưa cho gửi tổng chưa chốt |
| Thanh toán | Có nhận trả tại quầy không, ai xác nhận thu tiền và đối soát | Không chọn sẵn hoặc giả lập thành công |
| Nhân viên | Giải pháp đăng nhập, quyền, người trực, thời gian phản hồi, dự phòng, hủy và lưu dữ liệu | Chỉ kiểm thử với dữ liệu mẫu |
| Giao hàng | Vùng, phí, địa chỉ, dự kiến giao, hoàn/hủy và COD | Để ngoài MVP |

**iPOS.** [Tài liệu dịch vụ FoodHub](https://ipos.vn/chinh-sach-dieu-khoan-chung-dich-vu-ipos-foodhub/) mô tả kết nối nền tảng theo điều kiện. Chưa có bằng chứng NAVIDO được ghi đơn tùy chỉnh từ website. Xác minh sản phẩm đang dùng, quyền đối tác, API thử, mapping quán/món/modifier, mã đơn ngoài, đồng bộ trạng thái và chi phí. Trước đó cần quy trình nhân viên nhập iPOS một lần, có mã tham chiếu và đối soát để tránh tạo trùng.

**Zalo.** [Hướng dẫn OA](https://oa.zalo.me/home/documents/guides/tong-quan-cac-loai-tin-nhan-tren-zalo-official-account-_3651713298729094511?tab=library) và [quản lý nhóm GMF](https://oa.zalo.me/home/documents/guides/quan-ly-nhom-gmf_1954166378348758227) có mô tả kênh nhóm và tin mẫu. Cần xác minh loại OA, nhóm nhận, quyền ứng dụng, gói, hạn mức và phí. Không giả định gửi được vào nhóm cá nhân sẵn có. Chỉ thông báo mã đơn và liên kết nội bộ sau khi duyệt. Chưa cấu hình dịch vụ ngoài.

**Điểm duyệt kế tiếp** là 4.1 Menu và ảnh. Không thay checkout, cấu trúc DB, admin, POS hoặc các trang không liên quan trong bước đó.
