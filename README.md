# ULIS Vibe

Nền tảng kết nối thông tin **Sự kiện**, **Danh bạ 23 Câu lạc bộ** và **Tra cứu Chứng nhận Ngoại khóa / Điểm Rèn Luyện (A1, A2, A3)** dành cho sinh viên Trường Đại học Ngoại ngữ – ĐHQGHN (Dự án Nhóm 109 • Lớp FLF1007).

## Cấu trúc chính

- `index.html`: Trang cổng thông tin chính (Static HTML + Tailwind CDN + Vanilla JS).
- `css/style.css`: Stylesheet tùy chỉnh.
- `js/data.js`, `js/app.js`, `js/vendor/`: Dữ liệu sự kiện, CLB, chứng nhận và logic giao diện.
- `assets/`: Bộ hình ảnh, logo, poster sự kiện và ảnh CLB.
- `video/`: Video giới thiệu tương tác (`video/index.html`, `video/studio.js`, `video/ulis-vibe-intro.mp4`).
- `.nojekyll`, `404.html`: Cấu hình phục vụ static site trực tiếp trên GitHub Pages.

## Chạy thử trên máy

Khởi động một static HTTP server bất kỳ tại thư mục gốc:

```bash
python -m http.server 8000
```

Sau đó mở `http://localhost:8000`.

## Đẩy code & Host trên GitHub Pages

1. Tạo một repository mới trên GitHub (ví dụ `UlisVibe`, để chế độ **Public** nếu dùng GitHub Free cho Pages).
2. Kết nối remote và push nhánh `main`:
   ```bash
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
3. Trên GitHub, vào **Settings → Pages**:
   - **Source**: chọn `Deploy from a branch`
   - **Branch**: chọn `main` và thư mục `/ (root)` → nhấn **Save**.
4. Sau 1–2 phút, trang web sẽ hoạt động tại `https://<username>.github.io/<repo>/`.
