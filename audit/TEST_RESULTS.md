# Kết quả kiểm thử · 31/12/2026

**FAIL regression Playwright, 25/167 PASS và 142 FAIL.** Đây là số assertion theo case, gồm các lặp theo locale và viewport. Không thể suy ra 142 lỗi sản phẩm riêng biệt. 72 ca conversion/navigation lệch kỳ vọng CTA, 54 ca visual, 3 discovery và 13 ca khác. Không đánh dấu PASS các bước nằm sau assertion thất bại.

| Kiểm tra | Kết quả | Bằng chứng |
|---|---|---|
| Cài dependencies bằng lockfile | PASS sau khi cache offline thiếu gói | [deps](evidence/logs/deps.txt) |
| Docker production build gồm validate:menu | PASS, 32/32 static pages | [build](evidence/logs/docker.txt) |
| ESLint, tsc --noEmit, validate:baseline | PASS | [exit code](evidence/logs/status.txt) |
| Vitest | PASS 230/230, 56 file | [retest](evidence/logs/retest.txt) |
| Supabase pgTAP | PASS 87 test, 7 file | [DB](evidence/logs/dbtest.txt) |
| Integration nguyên bản | FAIL 1, PASS 14 | [lần đầu](evidence/logs/integration.txt) |
| Integration dùng tên container thử | PASS 15/15 | [lần hai](evidence/logs/integration2.txt) |
| Playwright Chromium production menu | FAIL 142, PASS 25 | [log](evidence/logs/e2e2.txt), [142 trace](evidence/traces/) |
| check-local-menu | PASS trên bản menu khi chờ HTTP ready | [log](evidence/logs/local2.txt) |
| check-operations, check-trial ×2 | PASS | [operations](evidence/logs/check-operations.txt), [trial](evidence/logs/check-trial.txt) |
| qa-ordering, qa-admin | PASS | [đặt món](evidence/logs/qa-ordering.txt), [admin](evidence/logs/qa-admin.txt) |
| validate:assets | BLOCKED, ENOENT D:\incoming-assets\navido ngay cả khi chạy từ repo gốc | [log](evidence/logs/assets-root.txt) |
| format:check | FAIL, 169 file gồm artifact và cấu hình trong bản sao | [log](evidence/logs/format-check.txt) |
| pnpm audit --prod | FAIL, 22 cảnh báo | [JSON](evidence/logs/dependencies.json) |
| Luồng ngoài sản phẩm thử | NOT APPLICABLE | [Giới hạn](CUSTOMER_JOURNEY_REPORT.md) |

## Giải thích những lần chạy lại

- Vitest ban đầu thiếu thư mục artifacts trong bản sao và có worker timeout. Chép đủ baseline, chạy pnpm test --maxWorkers=2 --testTimeout=30000. Giữ [log ban đầu](evidence/logs/test.txt).
- Supabase local dùng project_id navido-audit-731 và API 55321. tests/integration/menu-import.test.ts:18 ghi cứng tên container navido-website. Lần sau chỉ thay chuỗi tên container ở test trong bản sao. Không thay đổi assertion.
- check-local-menu kỳ vọng /admin/login trả 404 nên không dùng kết quả trên trial để kết luận lỗi. Lần khởi động riêng đầu tiên socket đóng, chờ HTTP 200 rồi chạy lại trên 3119 thành công.
- WebServer Next dev của Playwright timeout 60 giây trước khi chạy test. Sau đó dùng reuseExistingServer với bản production trên 3100, pnpm test:e2e --workers=3 --reporter=line --timeout=60000. Các suite visual đã nằm trong 167 ca.
- Test menu kỳ vọng 127 món và 13 danh mục, DOM hiện có 117 và 19. Trang chủ kỳ vọng 6 ảnh main, nhận 5. Visit có ảnh alt rỗng. Cần xác định ảnh có chức năng hay trang trí trước khi sửa. Xem [DOM](evidence/navigation.jsonl). Trace được lưu theo tên thư mục test, giải nén không bắt buộc, dùng pnpm exec playwright show-trace với tệp zip.

## Cách tái hiện trên bản sao sạch có cả phần chưa commit

Node 24.24.0, pnpm 10.34.5, Chrome headless, Chromium Playwright, Windows và Docker. Dùng bản sao tách riêng, không chép file env, .next, node_modules, backup, audit hay dữ liệu đã có. Chỉ dùng tên project mới và cổng chưa bị chiếm.

```powershell
corepack pnpm install --frozen-lockfile
node scripts/setup-trial.mjs
node scripts/setup-local.mjs
docker compose -p navido-audit-731 --env-file .env.trial -f compose.yaml -f compose.trial.yaml up -d --build
docker tag navido-audit-731-web navido-audit-menu731-web
docker compose -p navido-audit-menu731 --env-file .env.compose up -d --no-build
node scripts/check-local-menu.mjs
node scripts/check-operations.mjs
node scripts/check-trial.mjs
node scripts/qa-ordering.mjs
node scripts/qa-admin.mjs
```

Bản menu http://127.0.0.1:3100/vi/menu và trial http://127.0.0.1:3101/vi/menu, admin /admin/login. Với Supabase, đặt project_id riêng trên bản sao trước pnpm db:start, pnpm db:test và pnpm test:integration. Các [script bổ sung](evidence/scripts/) lưu dạng văn bản để không ảnh hưởng lint, chạy từ audit với bản sao trial ở work. Bản cuối của từng nhóm là links2, timed2 và history. Dữ liệu được đối chiếu trước khi dọn các volume thử nghiệm.

## Phạm vi còn thiếu

Không chạy trên Safari/thiết bị vật lý, screen reader thật, lưu lượng sản xuất, hàng đợi trên 200 đơn, mọi tổ hợp bộ lọc hoặc từng thao tác trên cả sáu viewport. Không đo INP người dùng thật hay xác nhận domain production. Không kiểm thử tấn công. Các screenshot và trace là dữ liệu thử nghiệm, không công bố ra ngoài.
