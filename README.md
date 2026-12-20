<div align="center">

# N.E.X.U.S. // Universal

**Liquid Glass AI HUD & 144Hz Live Canvas Extension cho Gemini, ChatGPT & Claude**

<p>
  <a href="https://github.com/minhduy0605/nexus-universal/raw/main/downloads/nexus-universal-extension-v1.zip">
    <img src="https://img.shields.io/badge/TAI_EXTENSION_v1.9.1_ZIP-00e5ff?style=for-the-badge&logo=googlechrome&logoColor=060a14" alt="Tải Extension v1.9.1" />
  </a>
  <a href="https://minhduy0605.github.io/nexus-universal/">
    <img src="https://img.shields.io/badge/MO_WEB_HUB_30%2B_NEN-00ff88?style=for-the-badge&logo=githubpages&logoColor=060a14" alt="Mở Web Hub 30+ nền" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/version-1.9.1-3b82f6?style=flat-square" alt="Version 1.9.1" />
  <img src="https://img.shields.io/badge/Canvas-144Hz_Native-06b6d4?style=flat-square" alt="Canvas 144Hz Native" />
  <img src="https://img.shields.io/badge/Manifest-V3-6366f1?style=flat-square" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/AI-Gemini%20%7C%20ChatGPT%20%7C%20Claude-ec4899?style=flat-square" alt="Gemini | ChatGPT | Claude" />
  <img src="https://img.shields.io/badge/100%25_Local-CSP_Safe-10b981?style=flat-square" alt="100% Local CSP Safe" />
</p>

<br />

<img src="docs/screenshots/gemini.png" alt="N.E.X.U.S. // Universal trên Gemini" width="100%" />

</div>

---

## Lịch sử phiên bản (Changelog)

Theo dõi nhanh toàn bộ thay đổi qua từng bản cập nhật để dễ đối chiếu khi nâng cấp Extension hoặc đồng bộ GitHub Pages.

### v1.9.1 (Mới nhất)
- **Lớp kính mờ thanh bên độc lập (`#ev-sidebar-frost`):** Tách lớp làm mờ sidebar ra khỏi DOM Angular/Material của Gemini để tránh xung đột `transform`/`contain`, đảm bảo thanh trượt **Làm mờ thanh bên (`0px` đến `32px`)** hoạt động mượt trên cả Gemini, ChatGPT và Claude.
- **Khôi phục Favicon & Web Hub Studio (Tự tạo nền):** Thêm lại biểu tượng favicon chữ N, nút **Tự tạo nền**, mục **Của tôi** lưu trên trình duyệt và trình tạo nền trực quan có xem thử 144Hz cùng nhập/xuất JSON.

### v1.9.0
- **Tối ưu 144Hz / 144fps nguyên bản:** Chuẩn hóa toàn bộ vật lý mưa, cánh hoa, hạt và độ mượt chuột theo `delta-time` (`dt * 60`), chạy khớp tần số quét màn hình (60Hz / 120Hz / 144Hz / 240Hz). Bật Canvas độ trễ thấp `{ alpha: false, desynchronized: true }` và giãn chu kỳ đo mép khung chat từ `180ms` lên `800ms` để hết giật khi gõ.
- **Sửa triệt để lỗi làm mờ thanh bên (Sidebar Blur):** Gỡ quy tắc `backdrop-filter: none !important` đè lên sidebar Gemini, bổ sung lớp kính mờ `backdrop-filter: blur(...) saturate(155%)` kèm độ đục thích ứng từ `0px` đến `32px`.
- **Sửa lỗi màu nút HUD góc dưới bên phải:** Tách biến `--fab-accent` độc lập theo nền đang chạy thật, không còn dính màu của thẻ vừa lướt qua trong Kho Nền.
- **Biểu tượng SVG riêng cho từng nền trong Kho Nền Extension:** Bỏ 3 ký tự lặp chung (`🕷` / `✦` / `⚡`), thay bằng icon SVG đúng chủ đề cho từng nền (hoa anh đào, sóng biển, hải đăng, lá phong, bông tuyết, trà sữa, rubik, tay cầm game, ly cà phê, hố đen, cá koi, nhện...).
- **Thiết kế lại toàn bộ Web Hub:** Giao diện tối giản chuẩn OLED Studio, màn hình chờ **Chào mừng đến với N.E.X.U.S.** tải trước 8 thẻ đầu không treo trang, tạm dừng thẻ ngoài vùng nhìn để cuộn mượt 144Hz, chia rõ **5 danh mục tiếng Việt** và chế độ xem thử toàn màn hình.

### v1.8.1
- **Thêm thanh chỉnh Làm mờ thanh bên (`0px` đến `32px`):** Tách riêng độ mờ kính cho sidebar ngay trong bảng Cài đặt HUD.
- **Vẽ lại và tinh chỉnh chi tiết nhiều nền:** Vẽ mới Biển Hè (`SUMMER-OCEAN`) với tán dừa và bụi dương xỉ, vẽ mới Lá Thu (`AUTUMN-MAPLE`) với 280 lá phong 5 thùy, thu nhỏ bông tuyết tỷ lệ chuẩn cho khung preview, sửa góc quét đèn hải đăng, khôi phục chi tiết Halloween, Cà phê đêm, Gaming RGB và Trung thu.
- **Thêm màn hình chờ Web Hub:** Hiển thị thanh tiến trình tải trước thẻ nền khi mở trang.

### v1.8.0
- **Tinh gọn kho nền thuần mã (Pure-Code Canvas2D):** Gỡ bỏ 12 nền cũ, giữ lại **30+ nền** (41 chủ đề vẽ bằng mã Canvas2D nhẹ máy), đồng nhất thông điệp và tối ưu tập trung cho đúng **3 nền tảng AI** (`Gemini`, `ChatGPT`, `Claude`).

### v1.7.0
- **Nâng cấp Kho Nền Stark Fabricator 3D & Đồng bộ Web Hub 2 chiều:** Bổ sung cầu nối trực tiếp `EV_HUB_PUSH_THEME` từ GitHub Pages sang tab AI theo thời gian thực, hỗ trợ tải và quản lý nền ngay trong HUD.

### v1.4.0
- **Chuyển đổi sang Chrome Extension Manifest V3:** Tích hợp sẵn 3 chế độ giao diện (`Clean`, `E.V.`, `J.A.R.V.I.S.`), Popup điều khiển nhanh trên thanh công cụ, Kho Media cục bộ (`IndexedDB`) cho Video Intro và Video nền cá nhân, kèm chế độ an toàn CSP.

---

## Tính năng nổi bật

- **Kính lỏng Liquid Glass đồng bộ 3 AI:** Làm trong suốt và phủ kính mờ cho sidebar, khung nhập chat, bong bóng tin nhắn, thẻ đính kèm và khung code trên **Gemini**, **ChatGPT** và **Claude** mà vẫn giữ chữ sắc nét, không phá bố cục.
- **3 Chế độ HUD tích hợp sẵn (`Clean` · `E.V.` · `J.A.R.V.I.S.`):** Chuyển tức thì từ Popup trên thanh công cụ hoặc trong bảng Cài đặt HUD.
- **Động cơ Canvas2D 144Hz siêu nhẹ:** Tự thích ứng tần số quét màn hình từ 60Hz đến 144Hz+, không dùng ảnh nặng, tự tạm dừng khi ẩn tab.
- **Web Hub 30+ nền chia 5 danh mục rõ ràng:** Xem trước trực tiếp từng nền trên [N.E.X.U.S. Web Hub](https://minhduy0605.github.io/nexus-universal/) và bấm **Gửi HUD** để đẩy thẳng sang tab AI.
- **Kho Media cục bộ (`IndexedDB`):** Tự nạp Video Intro và Video nền cá nhân (`.mp4` / `.webm`), tự xả RAM khi tắt nền hoặc chuyển tab.

---

## 5 Danh mục nền trên Web Hub

| Danh mục | Số lượng | Một số chủ đề tiêu biểu |
| :--- | :---: | :--- |
| **Tất cả** | 41 | Toàn bộ kho **30+ nền** pure-code Canvas2D |
| **Bốn mùa & Thiên nhiên** | 11 | Hoa Anh Đào Nhật, Biển Hè, Hải Đăng Đêm, Lá Thu, Tuyết Đông, Đêm Giáng Sinh, Trung Thu, Hồ Cá Koi, Đom Đóm |
| **Đô thị & Đời sống** | 8 | Góc Học Lofi, Cà Phê Đêm Mưa, Trà Sữa Trân Châu, Đêm Halloween, Gaming RGB, Sóng Lofi, Khối Rubik, Cyber Tokyo |
| **Vũ trụ & Khoa học** | 5 | Du Hành Vì Sao, Đêm Trăng, Sứa Phát Sáng, Hố Đen Vũ Trụ, Phòng Lab Lượng Tử |
| **Spider-Verse** | 17 | Standard Web, Spider-Gwen, Spider-Man 2099, Scarlet Spider, Spider-Noir, Symbiote, Anti-Venom, Iron Spider, Prowler Neon... |

---

## Trưng bày giao diện

### 1. Chạy mượt trên cả 3 nền tảng AI

| ChatGPT (`Spider-Gwen`) | Claude (`Cyber Tokyo`) |
| :---: | :---: |
| <img src="docs/screenshots/chatgpt.png" alt="ChatGPT Liquid Glass" width="100%" /> | <img src="docs/screenshots/claude.png" alt="Claude Liquid Glass" width="100%" /> |

### 2. Stark Fabricator 3D & Web Hub 30+ nền

| Stark Fabricator 3D (Chọn nền ngay trong AI) | Web Hub GitHub Pages (30+ nền 144Hz) |
| :---: | :---: |
| <img src="docs/screenshots/fabricator.png" alt="Stark Fabricator 3D" width="100%" /> | <img src="docs/screenshots/webhub.png" alt="N.E.X.U.S. Web Hub" width="100%" /> |

### 3. Popup điều khiển nhanh & Bảng tinh chỉnh chi tiết

| Popup thanh công cụ (3 chế độ) | Bảng Cài đặt HUD & Tinh chỉnh Glass/OLED |
| :---: | :---: |
| <img src="docs/screenshots/popup.png" alt="Extension Popup" width="280" /> | <img src="docs/screenshots/settings.png" alt="HUD Settings" width="300" /> |

---

## 3 Chế độ giao diện

| Chế độ | Phong cách | Hành vi khi mở tab AI |
| :--- | :--- | :--- |
| **E.V.** *(mặc định)* | Trải nghiệm gốc đầy đủ: Intro Video + Freeze-Frame Outro, Boot, FaceID + Vân tay, Mặt nạ và Stark Fabricator 3D | Chạy chuỗi Intro & xác minh đầy đủ |
| **J.A.R.V.I.S.** | Toàn bộ lõi Intro và HUD gốc với bộ nhãn `J.A.R.V.I.S.` cùng tông xanh dương và vàng Stark | Chạy chuỗi Intro & xác minh theo phong cách J.A.R.V.I.S. |
| **Clean** | Tối giản, bỏ qua màn Intro và xác minh khi mở tab mới | Vào thẳng khung chat kính lỏng |

---

## Hướng dẫn cài đặt & cập nhật lên v1.9.0

### Bước 1: Tải & giải nén Extension
Bấm nút bên dưới để tải trực tiếp gói cài đặt **v1.9.0**:

> **[⬇ Tải ngay `nexus-universal-extension-v1.zip`](https://github.com/minhduy0605/nexus-universal/raw/main/downloads/nexus-universal-extension-v1.zip)**

Giải nén ra một thư mục cố định trên máy (ví dụ `D:\AI Hub\nexus-universal-extension`, **không xóa thư mục này** sau khi cài). Nếu đang cập nhật từ bản cũ (như `v1.7.0` hoặc `v1.8.1`), chỉ cần giải nén ghi đè vào đúng thư mục cũ.

### Bước 2: Bật Chế độ nhà phát triển & nạp Extension
1. Mở trang tiện ích của trình duyệt:
   - **Brave:** `brave://extensions`
   - **Chrome:** `chrome://extensions`
   - **Edge:** `edge://extensions`
2. Bật công tắc **Chế độ dành cho nhà phát triển (Developer mode)** ở góc trên bên phải.
3. Nếu cài mới: bấm **Tải tiện ích đã giải nén (Load unpacked)** ở góc trên bên trái rồi chọn đúng thư mục `nexus-universal-extension`. Nếu nâng cấp bản cũ: chỉ cần bấm nút **Tải lại (Reload ↻)** trên thẻ tiện ích.

<p align="center">
  <img src="docs/screenshots/install-load-unpacked.png" alt="Bấm Tải tiện ích đã giải nén" width="460" />
</p>

<p align="center">
  <img src="docs/screenshots/install-select-folder.png" alt="Chọn thư mục nexus-universal-extension" width="600" />
</p>

4. Kiểm tra thẻ tiện ích hiển thị **N.E.X.U.S. // Universal 1.9.0** và đã bật sẵn (nhớ ghim icon lên thanh công cụ cho tiện bấm):

<p align="center">
  <img src="docs/screenshots/install-extensions-page.png" alt="N.E.X.U.S. // Universal đã cài thành công" width="100%" />
</p>

### Bước 3: Chọn nền 144Hz & nạp Video Intro / Video nền
1. Mở [Gemini](https://gemini.google.com/), [ChatGPT](https://chatgpt.com/) hoặc [Claude](https://claude.ai/) rồi bấm `F5`.
2. Mở [N.E.X.U.S. Web Hub](https://minhduy0605.github.io/nexus-universal/) để xem trước **30+ nền động**, bấm **Gửi HUD** (tự đồng bộ thẳng vào máy) hoặc **Copy ID** rồi dán vào **Stark Fabricator 3D** (`Alt + E`).
3. Để thêm Video Intro hoặc Video nền cá nhân (`.mp4` / `.webm`), bấm nút bánh răng góc dưới (hoặc nút **Kho Media** trong Popup) rồi kéo thả file vào:

<p align="center">
  <img src="docs/screenshots/media-vault.png" alt="Kho Media, Intro & Hồ Sơ" width="760" />
</p>

---

## Hướng dẫn toàn bộ Cài đặt (Settings)

Mở bảng **Cài đặt** bằng nút **⚙ Cài đặt** góc trên bên phải trong Stark Fabricator (`Alt + E`), hoặc bấm trực tiếp icon **N.E.X.U.S.** trên thanh công cụ.

### 1. Thao tác nhanh
| Nút bấm | Tác dụng |
| :--- | :--- |
| **▶ Phát lại Intro** | Chạy lại ngay hiệu ứng Intro của chế độ hiện tại. |
| **🎬 Video Intro & Nền** | Mở **Kho Media cục bộ (IndexedDB)** để tải thêm Video Intro, Video nền cá nhân (`.mp4` / `.webm`) hoặc sửa hồ sơ. |
| **↻ Chạy xác minh** | Chạy lại màn hình quét FaceID & Vân tay sinh trắc học. |
| **👤 Đổi tên & Thiết lập** | Đổi biệt danh chào mừng (mặc định là `USER`) và chọn chế độ mặc định. |
| **⚡ Tốc độ nền** | Đổi tốc độ chuyển động của nền động Canvas (`0.5x`, `1x`, `2x`). |
| **⏹ Tắt nền hiện tại** | Gỡ nền đang chạy, trả giao diện AI về mặc định và xả sạch RAM/GPU. |
| **🌐 Mở kho 30+ nền (Web Hub)** | Mở trang Web Hub để xem trước và gửi trực tiếp nền động về HUD. |

### 2. Bật / Tắt hiệu ứng
| Công tắc | Tác dụng |
| :--- | :--- |
| **Kính trong suốt UI** | Bật/tắt hiệu ứng kính lỏng mờ trên các nút, menu, thẻ đính kèm và khung nhập chat. |
| **Viền sáng theo nền** | Bật/tắt viền phát sáng đổi màu tự động theo tông màu của nền đang chạy. |
| **Vạch sáng thanh bên** | Bật/tắt đường tia sáng dọc ngăn cách thanh sidebar bên trái với khung chat. |
| **Kính mờ khung Code** | Bật/tắt kính trong suốt cho vỏ ngoài khung hiển thị mã nguồn (giữ chữ code luôn rõ). |
| **Làm trong nút tối** | Tự động quét và làm trong suốt các nút/thẻ nền đục của trang AI để không bị mảng đen che nền. |
| **Hiệu ứng bám khung chat** | Bật/tắt hiệu ứng bám mép khung nhập chat theo chủ đề: **tuyết phủ** (Noel/Đông), **giọt mưa** (Mưa đêm/Lofi/Cà phê), **lá phong** (Thu), **cánh hoa anh đào** (Xuân), **trân châu đen** (Trà sữa), **dải LED RGB** (Gaming/Sóng nhạc). |
| **Ẩn dòng nhắc AI** | Ẩn dòng chữ miễn trừ trách nhiệm nhỏ phía dưới khung nhập chat cho gọn mắt. |
| **Âm thanh hiệu ứng** | Bật/tắt tiếng phản hồi nhẹ khi bấm nút hoặc chạy hiệu ứng chào mừng. |
| **Tự phát Video Intro** | Tự động chạy chuỗi Video Intro khi tải lại trang (`F5`) ở chế độ E.V. / J.A.R.V.I.S. |
| **Chào mừng kính đen** | Bật/tắt hiệu ứng Loading + Chào mừng kính đen động học khi tải lại trang ở chế độ Clean. |

### 3. Thanh trượt tinh chỉnh
| Thanh trượt | Phạm vi | Tác dụng |
| :--- | :---: | :--- |
| **Làm tối nền** | `0%` đến `80%` | Phủ lớp tối dịu lên nền động để chữ chat dễ đọc hơn trên màn hình sáng hoặc OLED. |
| **Làm mờ nền (Blur)** | `0px` đến `18px` | Làm mờ hậu cảnh nền động/video phía sau (giữ khung chat, thanh bên và chữ sắc nét). |
| **Làm mờ thanh bên** | `0px` đến `32px` | Chỉnh riêng độ mờ kính (`backdrop-filter`) và độ đục nền cho thanh sidebar bên trái. |
| **Độ đục kính UI** | `0%` đến `100%` | Chỉnh độ đậm của lớp kính trên khung chat (`0%` trong suốt tối đa). |
| **Độ mờ kính UI** | `0px` đến `24px` | Chỉnh cường độ làm mờ xuyên kính của các khối giao diện. |
| **Âm lượng Intro** | `0%` đến `100%` | Chỉnh âm lượng mặc định khi phát Video Intro. |

---

## Mẹo đạt chuẩn 144Hz / 144fps thực tế

1. Bật **Tăng tốc phần cứng (Use graphics acceleration when available)** trong cài đặt trình duyệt (`chrome://settings/system` hoặc `brave://settings/system`) rồi khởi động lại trình duyệt.
2. Kiểm tra Windows đã đặt tần số quét màn hình ở `144Hz` (Settings > System > Display > Advanced display).
3. Nếu dùng laptop, cắm sạc hoặc chọn chế độ hiệu năng cân bằng/cao để Windows không tự hạ tần số quét trình duyệt xuống 60Hz.

---

## Phím tắt & Nền tảng hỗ trợ

| Phím tắt | Tác dụng |
| :--- | :--- |
| `Alt + E` | Mở / đóng **Stark Fabricator 3D** |
| `←` / `→` | Chuyển nền trước / sau trong Stark Fabricator |
| `↑` / `↓` hoặc `+` / `-` | Tăng / giảm âm lượng khi phát Intro Video |
| `Esc` | Bỏ qua Intro (chuyển sang Boot) hoặc đóng lớp phủ HUD |

| Nền tảng | Tên miền | Tối ưu riêng |
| :--- | :--- | :--- |
| **Google Gemini** | `gemini.google.com` | Liquid Glass toàn khung, kính mờ riêng cho thanh bên `bard-sidenav`, Energy Seam, tách riêng khung Canvas, ẩn dòng miễn trừ trách nhiệm |
| **ChatGPT** | `chatgpt.com`, `chat.openai.com` | Xóa dải đen mờ `--app-shell-content-fade`, kính lỏng cho bong bóng chat, sidebar và thẻ file, dời nút HUD gọn không che nút Voice/Gửi |
| **Claude** | `claude.ai` | Nhận diện hệ màu `oklab(...)`, xả trong suốt thanh header trên cùng, kính lỏng cho khối code và hộp thông báo, ẩn dòng miễn trừ trách nhiệm |

---

## Cấu trúc dự án

```text
nexus-universal/
├── index.html                  # Giao diện Web Hub OLED Studio (5 danh mục + màn hình chờ)
├── app.js                      # Logic Web Hub, Viewport Observer 144Hz & cầu nối HUD
├── style.css                   # CSS của Web Hub
├── theme-engine.js             # Động cơ render Canvas2D chuẩn hóa delta-time 144Hz
├── catalog.json                # Danh mục 30+ nền động (v1.9.0)
├── themes/                     # 41 file JSON định nghĩa từng nền pure-code
├── downloads/
│   └── nexus-universal-extension-v1.zip   # Gói tải nhanh Extension v1.9.0
├── docs/
│   └── screenshots/            # Ảnh trưng bày trên README
└── extension/                  # Mã nguồn Extension Manifest V3 (v1.9.0)
    ├── manifest.json
    ├── background.js
    ├── content/ev-hud.js
    ├── popup/
    └── icons/
```

---

## Riêng tư & Hiệu năng

- **100% cục bộ:** Cài đặt, video Intro và video nền lưu hoàn toàn trên trình duyệt của bạn (`chrome.storage.local` và `IndexedDB`), không thu thập hay gửi dữ liệu ra ngoài.
- **An toàn CSP:** Không dùng `innerHTML`, `outerHTML`, `eval` hay `new Function`.
- **Tối ưu GPU/RAM:** Tự tạm dừng vòng lặp Canvas và video nền khi chuyển tab hoặc thu nhỏ cửa sổ; chỉ render các thẻ nền đang hiện trong khung nhìn trên Web Hub.

---

<div align="center">
  Made by <a href="https://github.com/minhduy0605">minhduy0605</a>
</div>
