---
name: ev-theme-creator
description: Tạo bộ nền động (declarative JSON Canvas theme) cho E.V. Universal AI HUD và đăng ký vào catalog.json. Dùng khi người dùng nói cần skill tạo nền E.V. hoặc yêu cầu tạo theme mới cho repo ev-universal-ai-hud.
---

# E.V. Universal AI HUD — Theme Creator Skill

Tạo theme nền động **thuần JSON** tương thích 100% với cả **Web Hub** (`renderer.html` / `theme-engine.js`) và **Userscript** (`ev_universal_ai_hud.user.js` v12.1.0+).

## Quy trình bắt buộc

1. **Nghiên cứu chủ đề trước khi phối màu:**
   - Nếu chủ đề liên quan đến nhân vật, game, anime, phim, thương hiệu, hoặc phong cách nghệ thuật cụ thể, **tự tìm thông tin / bảng màu / đặc trưng thị giác** trên web (màu chủ đạo, màu phụ, họa tiết biểu tượng, bầu không khí).
2. **Thiết kế file `themes/<ID>.json`:**
   - `<ID>` viết **IN HOA**, chỉ dùng `A-Z`, `0-9`, `-`, `_` (tối đa 40 ký tự, khớp regex `/^[A-Z0-9_-]{2,40}$/`).
   - Chọn **1 màu nhấn (`accentColor`)** nổi bật trên nền tối và **1 màu phụ (`secondaryColor`)** hài hòa.
   - Nền `bg` gồm 2–3 mã hex **tối** (để chữ chat trắng trên Gemini/ChatGPT/Claude luôn dễ đọc).
   - Kết hợp **2–5 layer** hợp chủ đề từ danh sách 42 loại layer chuẩn của engine (xem bảng dưới). Tránh chồng quá nhiều layer hạt dày gây lag.
   - **Tối ưu hiệu năng:** giữ `sparks.count <= 60`, `stars.count <= 140`, `rain.count <= 80`, `petals.count <= 40`.
3. **Đăng ký vào `catalog.json`:**
   - Thêm 1 object vào mảng `"themes"` với đúng `id`, `name`, `origin`, `category`, `accentColor`, `accentRgb`, `secondaryColor`, `description`, `file` (`"themes/<ID>.json"`).
   - Không sửa hoặc xóa các theme có sẵn trừ khi người dùng yêu cầu.
4. **Kiểm tra trước khi trả kết quả:**
   - Validate JSON hợp lệ (`JSON.parse` / `python -m json.tool`).
   - Đảm bảo `accentRgb` khớp chính xác với `accentColor` (ví dụ `#00e5ff` → `"0, 229, 255"`).
   - Đảm bảo không có mã JS nhúng, URL lạ hay `.innerHTML`.

## Schema JSON chuẩn (`themes/<ID>.json`)

```json
{
  "id": "MY-THEME",
  "name": "My Theme",
  "origin": "Nguồn / Bộ sưu tập",
  "category": "suit",
  "accentColor": "#00e5ff",
  "accentRgb": "0, 229, 255",
  "secondaryColor": "#ff2a45",
  "description": "Mô tả ngắn 1 câu bằng tiếng Việt về hiệu ứng nền.",
  "bg": ["#04070e", "#081224", "#050914"],
  "vignetteRgb": "0, 229, 255",
  "vignetteAlpha": 0.14,
  "blooms": [
    { "x": 0.82, "y": 0.2, "r": 0.42, "color": "rgba(0, 229, 255, 0.22)" },
    { "x": 0.18, "y": 0.8, "r": 0.38, "color": "rgba(255, 42, 69, 0.18)", "px": -0.6, "py": -0.6 }
  ],
  "layers": [
    { "type": "hex", "rgb": "0, 229, 255", "speed": 1.0, "edgeFrac": 0.26, "alpha": 0.16 },
    { "type": "sparks", "count": 40, "rgb": "0, 229, 255", "edgeOnly": true, "speedMult": 0.9 }
  ]
}
```

Giá trị `category` thông dụng: `"suit"`, `"skill"`, `"nature"`, `"cyber"`, `"custom"`.

## 42 loại layer được hỗ trợ sẵn trong Engine

Chỉ dùng đúng các `type` và thuộc tính đã có sẵn dưới đây (không tự bịa `type` mới):

| `type` | Thuộc tính hỗ trợ | Gợi ý dùng |
| :--- | :--- | :--- |
| `armorRibs` | — | Gân giáp kim loại |
| `blueprint` | `color` | Lưới kỹ thuật / bản vẽ Stark |
| `cape2099` | — | Dải năng lượng/áo choàng bay |
| `circuit` | `color`, `pulseColor` | Mạch điện tử có xung chạy |
| `claws` | `rgb1`, `rgb2` | Vệt móng vuốt neon |
| `cloakBands` | — | Dải lụa tối chuyển động |
| `clouds` | `color`, `count` | Mây trôi nhẹ |
| `corners` | `color` | Khung ngắm 4 góc HUD |
| `coronaArcs` | — | Vòng quang điện / nhật hoa |
| `fireflies` | `count`, `minR`, `maxR`, `rgb` | Đom đóm lấp lánh |
| `forestTrunks` | — | Bóng thân cây rừng |
| `grain` | `count` | Hạt nhiễu phim nhẹ |
| `gwenDecor` | — | Họa tiết màu nước Spider-Gwen |
| `halftone` | `phase`, `rFrac`, `rgb`, `x`, `y` | Chấm halftone truyện tranh |
| `hex` | `alpha`, `edgeFrac`, `rgb`, `speed` | Lưới tổ ong nanotech |
| `hoodie` | — | Họa tiết mũ trùm tối giản |
| `jellyfish` | `count` | Sứa phát sáng trôi |
| `koi` | `count` | Cá koi bơi |
| `lightning` | `chance`, `coreColor`, `outerColor` | Tia sét chớp ngẫu nhiên |
| `mandala` | `color` | Vòng tròn phép thuật / mandala |
| `moon` | `x`, `y` | Mặt trăng phát sáng |
| `noirLights` | — | Đèn pha Noir mờ ảo |
| `petals` | `colors`, `count` | Cánh hoa rơi |
| `pondDecor` | — | Họa tiết mặt hồ |
| `portal` | `c1`, `c2`, `rFrac`, `x`, `y` | Cổng không gian / xoáy năng lượng |
| `radar` | `beamColor`, `rFrac`, `rgb`, `x`, `y` | Vòng quét radar |
| `rain` | `colors`, `count`, `slant` | Mưa rơi nghiêng |
| `reticle` | `color` | Tâm ngắm chiến thuật |
| `sakuraBranch` | — | Cành anh đào |
| `sense` | — | Sóng giác quan tỏa tròn |
| `shockwaves` | — | Sóng xung kích |
| `shoots` | `count` | Tia sao băng / vệt sáng |
| `skyline` | — | Đường chân trời thành phố |
| `sparks` | `count`, `edgeOnly`, `rgb`, `speedMult` | Hạt tia sáng trôi |
| `speedLines` | `count`, `rgb` | Vạch tốc độ anime/comic |
| `stars` | `colors`, `count`, `maxY` | Bầu trời sao |
| `sunbeams` | — | Tia nắng xuyên mây |
| `synthwave` | — | Lưới hoàng hôn retro synthwave |
| `tendrils` | `coreColor`, `count`, `outerColor`, `veinColor` | Xúc tu symbiote |
| `waldos` | `coreColor`, `jointColor`, `outerColor` | 4 càng cơ khí Stark |
| `web` | `pulseColor`, `pulseSpeed`, `px`, `py`, `radius`, `rings`, `rotSpeed`, `spokes`, `stroke`, `x`, `y` | Lưới tơ nhện 3D có xung |

## Cách người dùng gọi skill

> *"Dùng skill `ev-theme-creator`, tạo cho mình nền chủ đề `<tên chủ đề>`, ưu tiên `<tông màu / cảm giác>`."*

Khi nhận yêu cầu, AI thực hiện trọn gói: tìm thông tin chủ đề → tạo `themes/<ID>.json` → cập nhật `catalog.json` → kiểm tra JSON hợp lệ → trả lại file JSON (và hướng dẫn nạp thẳng qua Web Hub hoặc push lên GitHub).
