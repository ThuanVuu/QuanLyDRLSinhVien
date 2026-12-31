# Trường Cao Đẳng Kinh Tế TP.HCM (HCE) — Frontend (React + Vite)

Giao diện web cho hệ thống **Quản lý Điểm Rèn Luyện Sinh Viên**, thiết kế theo phong cách **tông màu trắng chủ đạo, hiện đại, hài hòa**, tương thích mượt mà trên cả **Desktop** và **Mobile Web (PWA)**.

---

## Tính năng nổi bật

- **Giao diện tối ưu cho cả Desktop & Mobile Web**:
  - Desktop: Thanh sidebar tinh gọn bên trái, lưới KPI và bảng quản lý rõ ràng.
  - Mobile Web: Thanh điều hướng dưới cùng (**Mobile Bottom Nav**) hỗ trợ `safe-area-inset` trên iOS, modal trượt kiểu **Bottom Sheet**, nút bấm/ô nhập tối ưu cảm ứng (`>= 44px`, font `16px` chống auto-zoom trên iOS Safari) và hỗ trợ thêm ra màn hình chính (**PWA Manifest**).
- **Đăng nhập & Đăng ký bảo mật**:
  - Màn hình xác thực căn giữa gọn gàng, tự động gắn sẵn đuôi **`@kthcm.edu.vn`** khi tạo tài khoản sinh viên, thanh đo độ mạnh mật khẩu trực quan, ẩn/hiện mật khẩu và nút điền nhanh tài khoản dùng thử (`Admin`, `Creator`, `Sinh viên`).
  - Giao tiếp API qua cookie `HttpOnly` (`credentials: 'include'`, `cache: 'no-store'`) kết hợp fallback `Authorization: Bearer` (lưu tạm trong `sessionStorage` theo phiên tab) để tương thích mượt với Safari iOS/macOS khi chặn third-party cookie và luôn tải dữ liệu mới nhất, kèm header chống CSRF (`X-Requested-With: XMLHttpRequest`).
- **Không gian Sinh viên (`user`)**:
  - Dashboard tổng quan điểm rèn luyện, danh sách **Hoạt động đã tham gia** (có placeholder khi chưa tham gia hoạt động nào) và lịch sử phiếu điểm.
  - Trang **Tự đánh giá DRL** theo từng học kỳ (chấm điểm 5 nhóm / 100 điểm, đính kèm minh chứng, **tự động lưu nháp khi có thay đổi**, tự quay về trang Tổng quan cùng thông báo xác nhận sau khi gửi xét duyệt).
  - Trang **Sự kiện & Hoạt động**: Xem thời gian bắt đầu – kết thúc sự kiện, đăng ký tham gia, mở **camera quét mã QR điểm danh trực tiếp** (hoặc dán mã/link), tự động đánh dấu hoàn tất và cộng điểm vào phiếu rèn luyện.
- **Không gian Ban tổ chức (`creator`)**:
  - Trang **Tổng quan Ban tổ chức** riêng biệt: 4 chỉ số KPI tổ chức sự kiện (tổng sự kiện, tổng lượt đăng ký & tỷ lệ lấp đầy, đã điểm danh, chưa điểm danh), cảnh báo sự kiện sắp đầy chỗ / cần đối chiếu, tiến độ đăng ký & điểm danh từng sự kiện và phân bổ sự kiện theo 5 nhóm tiêu chí (kèm gợi ý nhóm tiêu chí còn thiếu).
  - Không có mục **Tự đánh giá ĐRL**, không đăng ký/quét QR tham gia phong trào như sinh viên và không có quyền quản trị `/admin/*`.
  - Có quyền **Tạo / Chỉnh sửa / Xóa sự kiện**, **Lấy / tải / tạo lại mã QR điểm danh**, **đối chiếu điểm danh (Excel / CSV / Google Sheets)** và xem / tải **danh sách sinh viên đăng ký (.XLSX / .CSV)**.
- **Không gian Quản trị viên (`admin`)**:
  - Dashboard thống kê toàn trường, **đồ thị đường phân bố số lượng sinh viên theo từng xếp loại ĐRL** và nhật ký hoạt động gần đây.
  - **Tạo sự kiện, Cấp mã QR & Đối chiếu điểm danh**: Xem ảnh QR lớn, tải ảnh PNG, sao chép link điểm danh, tạo lại mã QR mới, **tải tệp CSV / Excel / link Google Sheets lên đối chiếu điểm danh** và tải danh sách sinh viên (.XLSX / .CSV).
  - **Xét duyệt phiếu điểm & Học kỳ**: Chỉ hiển thị phiếu đã gửi xét duyệt (ẩn bản nháp); khóa không cho sinh viên nộp lại sau khi đã phê duyệt; mở/đóng đợt đánh giá.
  - **Quản lý tài khoản & Phân quyền**: Tạo tài khoản, **chỉnh sửa thông tin tài khoản** (chỉ `admin`), đổi vai trò (`Sinh viên` / `Ban tổ chức` / `Quản trị viên`), khóa hoặc mở khóa tài khoản.
  - **Nhật ký bảo mật**: Tách 2 mục riêng — **Nhật ký Admin & Ban tổ chức** và **Rà soát tài khoản Sinh viên** (đều có thanh tìm kiếm theo tên tài khoản / email / hành động và bộ lọc theo khoảng ngày tháng).
- **Trợ lý AI Chatbot (Gemini 3.5 Flash-Lite)**:
  - Nút nổi **Trợ lý AI** ở góc dưới phải (tự điều chỉnh vị trí trên Mobile Web) luôn sẵn sàng trên mọi trang sau khi đăng nhập.
  - Tự động điều chỉnh năng lực & gợi ý nhanh theo vai trò: **Admin** (rà soát bảo mật từ nhật ký & báo cáo trực tiếp), **Ban tổ chức** (hỏi kỹ thông tin, xác nhận và tạo sự kiện kèm thẻ mã QR ngay trong khung chat), **Sinh viên** (gợi ý hoạt động đang mở phù hợp & xem tình hình ĐRL), cùng hướng dẫn sử dụng trang web cho mọi người dùng.

---

## Cấu trúc thư mục

```text
frontend/
├── public/
│   ├── hce-logo.svg              # Logo Trường Cao Đẳng Kinh Tế TP.HCM (HCE)
│   ├── manifest.webmanifest      # Cấu hình PWA cho Mobile Web
│   └── campus-hero.jpg
├── src/
│   ├── api/
│   │   └── client.js             # Fetch wrapper (credentials: include + CSRF header)
│   ├── components/
│   │   ├── AiChatbotWidget.jsx   # Widget Trợ lý AI (Gemini 3.5 Flash-Lite) truy vấn CSDL theo quyền, hiển thị thẻ QR khi tạo sự kiện
│   │   ├── AttendanceImportModal.jsx # Modal đối chiếu điểm danh CSV/Excel/Google Sheets (tự đóng & hiện banner thống kê khi thành công, giữ mở báo lỗi chi tiết khi sai cột)
│   │   ├── AvatarUploadModal.jsx # Tải ảnh đại diện có placeholder xem trước, kéo căn vị trí, thu phóng & xoay trước khi xác nhận
│   │   ├── Layout.jsx            # Sidebar Desktop + Mobile Bottom Nav
│   │   ├── ProtectedRoute.jsx    # Bảo vệ route theo đăng nhập & vai trò
│   │   ├── QrScannerModal.jsx    # Quét mã QR bằng camera (html5-qrcode) + nhập tay
│   │   ├── RegistrationsModal.jsx# Danh sách SV & xuất Excel (.XLSX) / .CSV với checkbox trạng thái ☑ / ☐
│   │   ├── SchoolLogo.jsx        # Component hiển thị logo HCE
│   │   └── StatusBadge.jsx       # Badge trạng thái, xếp loại & vai trò
│   ├── utils/
│   │   ├── dateFormat.js         # Chuẩn hóa định dạng ngày tổ chức sự kiện sang dd/mm/yy
│   │   └── excelExport.js        # Xuất file Excel định dạng đẹp (xlsx-js-style + jszip native Checkbox tick trực tiếp), CSV & đọc tệp đối chiếu
│   ├── context/
│   │   └── AuthContext.jsx       # Trạng thái người dùng & Toast notifications
│   ├── pages/
│   │   ├── AuthPage.jsx          # Đăng nhập & Tạo tài khoản
│   │   ├── DashboardPage.jsx     # Tổng quan (tự đổi theo vai trò)
│   │   ├── SelfEvaluationPage.jsx# Tự đánh giá 5 nhóm tiêu chí
│   │   ├── ActivitiesPage.jsx    # Sự kiện, cấp mã QR & quét QR điểm danh
│   │   ├── CheckInPage.jsx       # Trang tự động điểm danh khi quét QR từ camera máy
│   │   ├── AdminReviewsPage.jsx  # Xét duyệt phiếu điểm & Quản lý học kỳ
│   │   ├── AdminUsersPage.jsx    # Quản lý tài khoản & Phân quyền RBAC
│   │   ├── AdminSecurityPage.jsx # Nhật ký bảo mật hệ thống
│   │   └── ProfilePage.jsx       # Hồ sơ cá nhân & Đổi mật khẩu
│   ├── styles/
│   │   └── theme.css             # Hệ thống thiết kế tông trắng & responsive Mobile Web
│   ├── App.jsx
│   └── main.jsx
├── .github/workflows/deploy.yml  # Tự động build & deploy lên GitHub Pages
├── index.html
├── .env.example                  # Mẫu biến môi trường VITE_API_URL
├── .env.production               # Cấu hình sẵn URL Backend Render cho bản production
├── vercel.json                   # Rewrite SPA cho React Router khi deploy Vercel
├── vite.config.js                # Proxy /api -> http://localhost:4001 & host: true
└── package.json
```

---

## Hướng dẫn cài đặt & chạy

### 1. Yêu cầu
- **Node.js v20+**
- Backend API đang chạy tại `http://localhost:4001` (xem cấu hình proxy trong `vite.config.js`).

### 2. Cài đặt & chạy môi trường phát triển
```bash
npm install
npm run dev
```
- Truy cập trên máy tính: **`http://localhost:5173`**
- Truy cập trên điện thoại (chung Wi-Fi): mở địa chỉ **Network** (`http://<IP-máy-tính>:5173`) mà Vite hiển thị trên Terminal.

### 3. Build bản Production & Deploy GitHub Pages / Vercel
Bản production đã được cấu hình sẵn trong `.env.production` và `src/api/client.js` để tự động kết nối tới Backend Render: **`https://quanlydrlsinhvienbe.onrender.com`**.

```bash
npm run build
npm run preview
```
- **GitHub Pages (`https://thuanvuu.github.io/QuanLyDRLSinhVien/`)**: Đã tích hợp sẵn GitHub Actions workflow `.github/workflows/deploy.yml` tự động build với `VITE_BASE_PATH=/QuanLyDRLSinhVien/`, tạo `404.html` cho React Router và deploy thư mục `dist/` mỗi khi `git push`. Trong GitHub repo → **Settings → Pages → Source**, chọn **GitHub Actions**.
- **Vercel / Netlify**: Hỗ trợ sẵn `vercel.json` (tự động build với `base: '/'` và kết nối `https://quanlydrlsinhvienbe.onrender.com/api`).
- Đảm bảo đã thêm `https://thuanvuu.github.io` vào biến `FRONTEND_URLS` trên Render Backend và đặt `NODE_ENV=production` để cookie đăng nhập hoạt động giữa 2 tên miền.

---

## Tài khoản dùng thử
- **Admin:** `admin@kthcm.edu.vn` / `Admin@123456`
- **Creator:** `creator@kthcm.edu.vn` / `Creator@123456`
- **Sinh viên:** `sv001@kthcm.edu.vn` / `Student@123`
