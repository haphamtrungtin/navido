# Khả năng tiếp cận

axe-core 4.13.0, Chrome 1440, WCAG A/AA qua các tag 2.0, 2.1, 2.2 AA. Không đồng nghĩa chứng nhận tuân thủ.

| URL | Kết quả tự động |
| --- | --- |
| /vi | Không phát hiện theo bộ rule |
| /vi/menu | Không phát hiện theo bộ rule |
| /vi/visit | Không phát hiện theo bộ rule |
| /vi/about | Không phát hiện theo bộ rule |
| /vi/our-space | color-contrast × 1 |
| /vi/roastery | color-contrast × 1 |
| /vi/checkout | document-title × 1 |
| /vi/staff | document-title × 1 |
| /vi/orders/NV-B12509D8C95F | document-title × 1 |
| /admin/login | Không phát hiện theo bộ rule |
| /admin | Không phát hiện theo bộ rule |
| /admin/orders | Không phát hiện theo bộ rule |
| /admin/menu | Không phát hiện theo bộ rule |
| /admin/menu/categories | Không phát hiện theo bộ rule |
| /admin/menu/new | Không phát hiện theo bộ rule |
| /admin/menu/row-2-signature | Không phát hiện theo bộ rule |
| /admin/menu/preview | Không phát hiện theo bộ rule |
| /admin/settings | Không phát hiện theo bộ rule |
| /admin/promotions | Không phát hiện theo bộ rule |
| /admin/team | Không phát hiện theo bộ rule |
| /admin/menu/invalid | Không phát hiện theo bộ rule |
| /vi/404 | html-has-lang × 1 |
| /vi/orders/bad | document-title × 1 |
| /xx/menu | html-has-lang × 1 |

Kiểm tra bàn phím bằng Playwright trên menu mobile với reduced motion. Sáu lần Tab đầu có outline 2 px. Escape đóng giỏ và trả focus về nút Giỏ hàng (1). Ảnh [roastery](evidence/screenshots/vi_roastery-375.jpg) cho thấy nhãn tối chìm trên nền tối. Tương phản 1,36 và 1,40 theo [axe](evidence/accessibility/axe.jsonl). Ba trang giao dịch thiếu title, lỗi điện thoại phụ thuộc ngôn ngữ Chrome. Chưa kiểm tra NVDA/VoiceOver thực, zoom trình duyệt 200% hay toàn bộ tiêu chí vùng chạm. Xem [focus](evidence/extra.jsonl).
