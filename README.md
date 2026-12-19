<div align="center">

# N.E.X.U.S. // Universal

**Liquid Glass AI HUD & 60FPS Live Canvas Extension cho Gemini, ChatGPT & Claude**

[![Tải Extension v1.0.0](https://img.shields.io/badge/⬇_TẢI_EXTENSION_v1.0.0_(.ZIP)-00e5ff?style=for-the-badge&logo=googlechrome&logoColor=060a14)](https://github.com/minhduy0605/nexus-universal/raw/main/downloads/nexus-universal-extension-v1.zip)
[![Mở Web Hub](https://img.shields.io/badge/🌐_MỞ_WEB_HUB_(54_NỀN)-00ff88?style=for-the-badge&logo=githubpages&logoColor=060a14)](https://minhduy0605.github.io/nexus-universal/)

![Version](https://img.shields.io/badge/version-1.0.0-3b82f6?style=flat-square)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-6366f1?style=flat-square)
![Platforms](https://img.shields.io/badge/AI-Gemini%20%7C%20ChatGPT%20%7C%20Claude-ec4899?style=flat-square)
![Privacy](https://img.shields.io/badge/100%25_Local-CSP_Safe-10b981?style=flat-square)

<br />

<img src="docs/screenshots/gemini.png" alt="N.E.X.U.S. // Universal trên Gemini" width="100%" />

</div>

---

## Tính năng nổi bật

- **Kính lỏng Liquid Glass đồng bộ 3 AI:** Xả trong suốt sidebar, khung nhập chat, bong bóng tin nhắn, thẻ đính kèm và khối code trên **Gemini**, **ChatGPT** và **Claude** mà vẫn giữ chữ sắc nét, không phá layout code/Canvas.
- **3 Chế độ HUD tích hợp sẵn (`Clean` · `E.V.` · `J.A.R.V.I.S.`):** Đổi tức thì từ Popup trên thanh công cụ hoặc trong bảng Cài đặt HUD.
- **Chuỗi Intro & Stark Fabricator 3D:** Giữ trọn trải nghiệm Intro Video + Freeze-Frame Outro, Boot, FaceID + Vân tay chạy động theo phiên, hiệu chuẩn mặt nạ và kho chọn nền 3D.
- **Kho nền 54 chủ đề & Đồng bộ Web Hub 2 chiều:** Bấm chọn nền trên [N.E.X.U.S. Web Hub](https://minhduy0605.github.io/nexus-universal/) là tự đẩy thẳng vào Stark Fabricator bên tab AI theo thời gian thực.
- **Kho Media cục bộ (`IndexedDB`):** Tự nạp video Intro và video nền cá nhân (`.mp4` / `.webm`), tự xả RAM và tạm dừng khi ẩn tab.

---

## Trưng bày giao diện

### 1. Chạy mượt trên cả 3 nền tảng AI

| ChatGPT (`Spider-Gwen`) | Claude (`Cyber Tokyo`) |
| :---: | :---: |
| <img src="docs/screenshots/chatgpt.png" alt="ChatGPT Liquid Glass" width="100%" /> | <img src="docs/screenshots/claude.png" alt="Claude Liquid Glass" width="100%" /> |

### 2. Stark Fabricator 3D & Web Hub 54 Nền

| Stark Fabricator 3D (Chọn nền ngay trong AI) | Web Hub GitHub Pages (54 Nền OLED 60fps) |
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

## Hướng dẫn cài đặt chi tiết (có hình minh họa)

### Bước 1: Tải & giải nén Extension
Bấm nút bên dưới để tải trực tiếp gói cài đặt **v1.0.0**:

> **[⬇ Tải ngay `nexus-universal-extension-v1.zip`](https://github.com/minhduy0605/nexus-universal/raw/main/downloads/nexus-universal-extension-v1.zip)**

Giải nén file vừa tải ra một thư mục cố định trên máy (ví dụ `D:\AI Hub\nexus-universal-extension`, **không xóa thư mục này** sau khi cài).

---

### Bước 2: Bật Chế độ nhà phát triển & nạp Extension
1. Mở trình duyệt và gõ vào thanh địa chỉ:
   - **Brave:** `brave://extensions`
   - **Chrome:** `chrome://extensions`
   - **Edge:** `edge://extensions`
2. Bật công tắc **Chế độ dành cho nhà phát triển (Developer mode)** ở góc trên bên phải.
3. Bấm nút **Tải tiện ích đã giải nén (Load unpacked)** ở góc trên bên trái:

<p align="center">
  <img src="docs/screenshots/install-load-unpacked.png" alt="Bấm Tải tiện ích đã giải nén" width="460" />
</p>

4. Chọn đúng thư mục **`nexus-universal-extension`** vừa giải nén rồi bấm **Select Folder**:

<p align="center">
  <img src="docs/screenshots/install-select-folder.png" alt="Chọn thư mục nexus-universal-extension" width="600" />
</p>

5. Thấy thẻ **N.E.X.U.S. // Universal 1.0.0** hiện lên và bật sẵn như hình dưới là cài thành công (nhớ ghim icon lên thanh công cụ cho tiện bấm):

<p align="center">
  <img src="docs/screenshots/install-extensions-page.png" alt="N.E.X.U.S. // Universal 1.0.0 đã cài thành công" width="100%" />
</p>

---

### Bước 3: Chọn nền 60fps & nạp Video Intro / Video nền
1. Mở [Gemini](https://gemini.google.com/), [ChatGPT](https://chatgpt.com/) hoặc [Claude](https://claude.ai/) rồi bấm `F5`.
2. Mở [N.E.X.U.S. Web Hub](https://minhduy0605.github.io/nexus-universal/) để xem trước **54 nền động**, bấm **⚡ Gửi HUD** (tự đồng bộ thẳng vào máy) hoặc **Copy ID** rồi dán vào **Stark Fabricator 3D** (`Alt + E`).
3. Để thêm Video Intro hoặc Video nền cá nhân (`.mp4` / `.webm`), bấm nút bánh răng góc dưới (hoặc nút **Kho Media** trong Popup) rồi kéo thả file vào:

<p align="center">
  <img src="docs/screenshots/media-vault.png" alt="Kho Media, Intro & Hồ Sơ" width="760" />
</p>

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
| **Google Gemini** | `gemini.google.com` | Liquid Glass toàn khung, Energy Seam, kính mờ tách riêng khung *Máy tính từ xa* & Canvas, ẩn dòng miễn trừ trách nhiệm |
| **ChatGPT** | `chatgpt.com`, `chat.openai.com` | Xóa dải đen mờ `--app-shell-content-fade`, kính lỏng cho bong bóng chat, sidebar và thẻ file, dời nút HUD gọn không che nút Voice/Gửi |
| **Claude** | `claude.ai` | Nhận diện hệ màu `oklab(...)`, xả trong suốt thanh header trên cùng, kính lỏng cho khối code và hộp thông báo, ẩn dòng miễn trừ trách nhiệm |

---

## Cấu trúc dự án

```text
nexus-universal/
├── index.html                  # Giao diện Web Hub trên GitHub Pages
├── app.js                      # Logic Web Hub & cầu nối đồng bộ HUD
├── styles.css                  # CSS của Web Hub
├── catalog.json                # Danh mục 54 nền động
├── themes/                     # 54 file JSON định nghĩa từng nền
├── downloads/
│   └── nexus-universal-extension-v1.zip   # Gói tải nhanh Extension v1.0.0
├── docs/
│   └── screenshots/            # Ảnh trưng bày trên README
└── extension/                  # Mã nguồn Extension Manifest V3 (v1.0.0)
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
- **Tối ưu GPU/RAM:** Tự tạm dừng vòng lặp Canvas và video nền khi bạn chuyển tab hoặc thu nhỏ cửa sổ.

---

<div align="center">
  Made by <a href="https://github.com/minhduy0605">minhduy0605</a>
</div>
