# N.E.X.U.S. // Universal

**Neural Extension for Universal Styling** — Tiện ích mở rộng trình duyệt (Manifest V3) siêu nhẹ dành cho **Gemini, Claude, ChatGPT và DeepSeek**, đi kèm kho **25 nền động 24 FPS** tối ưu cho màn hình OLED và 3 chế độ giao diện tách biệt (**Clean**, **E.V.**, **J.A.R.V.I.S.**).

## Điểm nổi bật

- **Không cần Tampermonkey:** Cài trực tiếp như một Extension Manifest V3 trên Brave, Chrome, Edge, Opera, Cốc Cốc.
- **3 chế độ giao diện (Lazy-load, 0 RAM thừa):**
  - **Clean (Mặc định):** Màn hình chào mừng theo giờ (< 1 giây) kèm tia sáng mảnh rồi tan thẳng vào giao diện kính mượt mà.
  - **E.V. (Spider-Man):** Màn quét sinh trắc học 3 nhịp (Node & Phiên thật, DNA, Sóng thần kinh) lấy cảm hứng từ hệ thống quét DODC, nhảy thông số động mỗi phiên.
  - **J.A.R.V.I.S. (Iron Man):** Màn khởi động Arc Reactor SVG xanh cyan/vàng đồng gọn nhẹ, hỗ trợ tự đặt tên trợ lý.
- **Tối ưu GPU / RAM:** Inject CSS thuần theo từng trang ở `document_start`, tách riêng khung kính mờ ngăn cách cho Canvas / Artifact / Panel bên phải, cache nền tĩnh Canvas bằng offscreen canvas, chạy 24 FPS ở 0.65x và tự dừng khi ẩn tab.
- **Khóa triệt để lỗi âm thanh Intro:** Dùng mã phiên `sessionToken` và xóa hẳn thẻ `<video>` + thu hồi `Blob URL` ngay khi bấm bỏ qua.
- **Liên kết 2 chiều với Web Hub:** Chọn nhanh 25 nền ngay trong popup Extension hoặc bấm áp dụng trực tiếp từ GitHub Pages Web Hub.

## Cài đặt nhanh trong 30 giây

1. Tải bản phát hành mới nhất (`nexus-universal-extension-v1.0.0.zip`) và **giải nén** ra một thư mục cố định trên máy.
2. Mở trình duyệt, vào `brave://extensions` (hoặc `chrome://extensions` / `edge://extensions`).
3. Bật **Developer mode (Chế độ dành cho nhà phát triển)** ở góc trên phải.
4. Bấm **Load unpacked (Tải tiện ích đã giải nén)** và chọn thư mục `extension/` vừa giải nén.
5. Ghim icon **N.E.X.U.S.** lên thanh công cụ và mở Gemini, Claude, ChatGPT hoặc DeepSeek để sử dụng.

## Cấu trúc kho mã nguồn

- `extension/`: Toàn bộ mã nguồn Extension Manifest V3 (nạp trực tiếp vào trình duyệt).
- `themes/` & `catalog.json`: Kho 25 nền động JSON dùng chung cho cả Extension và Web Hub.
- `index.html`, `style.css`, `app.js`, `theme-engine.js`: Trang GitHub Pages Web Hub xem trước nền toàn màn hình.
- `skills/nexus-theme-creator/SKILL.md`: Skill tạo thêm nền JSON mới chuẩn 42 layer.
