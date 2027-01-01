# Hiệu năng lab

Docker production trên localhost, Chrome headless. Mỗi ô là trung vị 3 lần. 1440×900 không giới hạn, 390×844 giả lập CPU ×4, trễ 100 ms, tải 500 KB/s, gửi 200 KB/s. Context mới cho cold, cùng context cho warm. Đọc PerformanceObserver sau load + 1,2 s. Máy đồng thời chạy các suite khác, kết quả có thể nhiễu. Không có INP thực địa.

| Trang | Rộng | Cache | TTFB ms | FCP ms | LCP ms | CLS | KiB | JS KiB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /vi | 1440 | cold | 579 | 1952 | 2020 | 0 | 776 | 158 |
| /vi | 1440 | warm | 283 | 660 | 724 | 0 | 14 | 0 |
| /vi | 390 | cold | 324 | 4160 | 4368 | 0 | 776 | 158 |
| /vi | 390 | warm | 301 | 1432 | 1500 | 0 | 14 | 0 |
| /vi/menu | 1440 | cold | 721 | 2032 | 3000 | 0 | 915 | 254 |
| /vi/menu | 1440 | warm | 760 | 1228 | 1776 | 0 | 37 | 0 |
| /vi/menu | 390 | cold | 521 | 6100 | 6100 | 0 | 915 | 254 |
| /vi/menu | 390 | warm | 500 | 2100 | 2100 | 0 | 37 | 0 |
| /vi/visit | 1440 | cold | 98 | 904 | 904 | 0.0005 | 606 | 158 |
| /vi/visit | 1440 | warm | 76 | 296 | 296 | 0.0004 | 0 | 0 |
| /vi/visit | 390 | cold | 135 | 3292 | 3444 | 0 | 597 | 158 |
| /vi/visit | 390 | warm | 105 | 1164 | 1164 | 0 | 0 | 0 |
| /admin/login | 1440 | cold | 334 | 1336 | 1868 | 0 | 753 | 239 |
| /admin/login | 1440 | warm | 128 | 504 | 576 | 0 | 5 | 0 |
| /admin/login | 390 | cold | 268 | 3720 | 3836 | 0 | 752 | 239 |
| /admin/login | 390 | warm | 110 | 1000 | 1080 | 0 | 5 | 0 |

## Lighthouse /vi/menu

| Preset | n | Điểm | FCP ms | LCP ms | TBT ms | SI ms | CLS | Unused JS ms¹ | Unused CSS ms¹ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mobile | 3 | 46 | 1933 | 4862 | 4100 | 5964 | 0 | 0 | 0 |
| desktop | 3 | 70 | 554 | 1093 | 527 | 2288 | 0 | 0 | 0 |

¹ Giá trị numericValue của audit tiết kiệm thời gian. Xem JSON gốc trong [performance](evidence/performance/). TBT chỉ lấy từ Lighthouse. Các mẫu CDP lưu tổng thời gian long task vượt 50 ms riêng trong tbtProxy.

Menu mobile cold LCP 6.100 ms, warm 2.100 ms. Mẫu cold thứ hai tải 936.595 B, font 168.444 B, CSS 134.104 B và JS 260.319 B. Lighthouse mobile báo khoảng 117 KiB JS chưa dùng. Ưu tiên phân tích font và tách phần tương tác ngoài màn hình, kiểm chứng bằng chạy lại trên máy rảnh. Chưa xác lập quan hệ nhân quả hay mức cải thiện. API load owner đầu tiên 97.381 B, 532 ms, các lần sau 142–179 ms trong extra.jsonl. Phân biệt load toàn bộ với inbox. Chưa profile SQL, listener hoặc rò rỉ bộ nhớ.
