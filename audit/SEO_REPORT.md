# SEO cục bộ

| URL | Title | Mô tả | H1 | JSON-LD | Canonical | Hreflang | OG image |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /vi | NAVIDO | Có | 1 | 1 | — | 0 | — |
| /vi/menu | Thực đơn / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /vi/visit | Ghé thăm NAVIDO | Có | 1 | 1 | — | 0 | — |
| /vi/about | Về NAVIDO | Có | 1 | 1 | — | 0 | — |
| /vi/our-space | Không gian / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /vi/roastery | Xưởng rang / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /en | NAVIDO | Có | 1 | 1 | — | 0 | — |
| /en/menu | Menu / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /en/visit | Visit NAVIDO | Có | 1 | 1 | — | 0 | — |
| /en/about | About NAVIDO | Có | 1 | 1 | — | 0 | — |
| /en/our-space | Our space / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /en/roastery | Roastery / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /ko | NAVIDO | Có | 1 | 1 | — | 0 | — |
| /ko/menu | 메뉴 / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /ko/visit | NAVIDO 방문 | Có | 1 | 1 | — | 0 | — |
| /ko/about | NAVIDO 소개 | Có | 1 | 1 | — | 0 | — |
| /ko/our-space | 공간 / NAVIDO | Có | 1 | 1 | — | 0 | — |
| /ko/roastery | 로스터리 / NAVIDO | Có | 1 | 1 | — | 0 | — |

Robots cho phép /, sitemap 200 nhưng rỗng. src/lib/metadata.ts chủ đích bỏ alternates và sitemap khi siteUrl null. Phải kiểm tra origin của build phát hành trước khi kết luận về production. Xác nhận JSON-LD trong DOM, chưa xác minh rich results hay hồ sơ doanh nghiệp ngoài website. Admin, checkout, staff và orders có noindex, nofollow. Các trang giới thiệu và menu được kiểm tra qua HTML, DOM và bộ discovery. Ảnh chia sẻ thiếu og:image trong mẫu local. Đối chiếu [routes](evidence/routes.jsonl), [robots và sitemap](evidence/http.jsonl), [liên kết](evidence/links2.jsonl).
