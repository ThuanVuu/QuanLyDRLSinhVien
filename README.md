# Trường Cao Đẳng Kinh Tế TP.HCM (HCE) — Frontend (React + Vite)

Giao diện web cho hệ thống **Quản lý Điểm Rèn Luyện Sinh Viên**, thiết kế theo phong cách **tông màu trắng chủ đạo, hiện đại, hài hòa** với font chữ **Open Sans**, tương thích mượt mà trên cả **Desktop** và **Mobile Web (PWA)**.

> **Hệ thống thiết kế (Design System):** nền trắng ngà kèm hiệu ứng ánh sáng gradient nhẹ, bóng đổ nhiều lớp mềm mại, bo góc lớn (14–26px), banner đầu trang `.page-hero` chuyển sắc nhẹ, thẻ hoạt động phân màu thanh viền trên theo 5 nhóm tiêu chí, thanh tiến độ tổng điểm tự đánh giá, nút chính gradient xanh dương – chàm, thanh chỉ báo menu đang chọn, Topbar / Bottom Nav dạng kính mờ (glassmorphism), thẻ KPI có icon gradient, hiệu ứng chuyển trang / mở modal / toast mượt mà, thanh cuộn tinh gọn và hỗ trợ `prefers-reduced-motion` cho người dùng nhạy cảm chuyển động.

---

## Tính năng nổi bật

- **Giao diện tối ưu cho cả Desktop & Mobile Web**:
  - Desktop: Thanh sidebar tinh gọn bên trái (bấm thẻ tài khoản ở góc dưới để mở nhanh trang Hồ sơ & Mật khẩu), lưới KPI và bảng quản lý rõ ràng.
  - Mobile Web: Thanh điều hướng dưới cùng (**Mobile Bottom Nav**) hỗ trợ `safe-area-inset` trên iOS, modal trượt kiểu **Bottom Sheet**, nút bấm/ô nhập tối ưu cảm ứng (`>= 44px`, font `16px` chống auto-zoom trên iOS Safari) và hỗ trợ thêm ra màn hình chính (**PWA Manifest**).
  - Độ ổn định cao khi chạy trên GitHub Pages: hỗ trợ timeout kết nối thông minh khi Render khởi động lại, màn hình chờ có logo HCE, định tuyến không phân biệt hoa/thường (`resolveRouterBasename`) và `AppErrorBoundary` chống trắng trang.
- **Đăng nhập & Đăng ký bảo mật**:
  - Màn hình xác thực căn giữa gọn gàng, tự động gắn sẵn đuôi **`@kthcm.edu.vn`** khi tạo tài khoản sinh viên, thanh đo độ mạnh mật khẩu trực quan, ẩn/hiện mật khẩu và nút điền nhanh tài khoản dùng thử (`Admin`, `Ban tổ chức`, `Sinh viên 01`).
  - Giao tiếp API qua cookie `HttpOnly` (`credentials: 'include'`, `cache: 'no-store'`) kết hợp fallback `Authorization: Bearer` (lưu tạm trong `sessionStorage` theo phiên tab) để tương thích mượt với Safari iOS/macOS khi chặn third-party cookie, kèm header chống CSRF (`X-Requested-With: XMLHttpRequest`).
- **Sinh viên (`user`)**:
  - Dashboard tổng quan điểm rèn luyện, cảnh báo phiếu đang chờ duyệt kèm nút chỉnh sửa nhanh, danh sách **Hoạt động đã tham gia** (có placeholder khi chưa tham gia) và lịch sử phiếu điểm.
  - Trang **Tự đánh giá DRL** theo từng học kỳ (chấm điểm 5 nhóm / 100 điểm, đính kèm minh chứng, **tự động lưu nháp khi có thay đổi**, tự quay về trang Tổng quan cùng thông báo xác nhận sau khi gửi xét duyệt; khóa chỉnh sửa khi đã được phê duyệt).
  - Trang **Sự kiện & Hoạt động**: Hiển thị ngày tổ chức theo định dạng `dd/mm/yy` kèm khung giờ bắt đầu – kết thúc, đăng ký / hủy đăng ký tham gia, mở **camera quét mã QR điểm danh trực tiếp** (hoặc dán mã/link), tự động đánh dấu hoàn tất và cộng điểm vào phiếu rèn luyện.
- **Ban tổ chức (`creator`)**:
  - Trang **Tổng quan Ban tổ chức (`CreatorDashboard`)** riêng biệt: 4 chỉ số KPI tổ chức sự kiện (tổng sự kiện, tổng lượt đăng ký & tỷ lệ lấp đầy, đã điểm danh, chưa điểm danh kèm số sự kiện đã chốt), tiến độ đăng ký & điểm danh từng sự kiện (thanh tiến độ kép) và phân bổ sự kiện theo 5 nhóm tiêu chí (kèm gợi ý nhóm tiêu chí còn thiếu).
  - Không có mục **Tự đánh giá ĐRL**, không đăng ký/quét QR tham gia phong trào như sinh viên và không có quyền quản trị `/admin/*`.
  - Có quyền **Tạo / Chỉnh sửa / Xóa sự kiện**, **Lấy / tải / tạo lại mã QR điểm danh**, **Chốt điểm danh (khóa quét QR & đăng ký thêm)**, **đối chiếu điểm danh (Excel / CSV / Google Sheets)** và xem / tải **danh sách sinh viên đăng ký (.XLSX có checkbox tick trực tiếp / .CSV)**.
- **Quản trị viên (`admin`)**:
  - Dashboard thống kê toàn trường, **đồ thị đường cong phân bố xếp loại ĐRL** (chạy từ `Kém` → `Xuất sắc`, tooltip nổi & lưới 6 thẻ đồng bộ hover), **xuất bảng tổng hợp ĐRL toàn bộ sinh viên ra file Excel (`.XLSX` định dạng đẹp) & `.CSV`**, nhật ký hoạt động gần đây, **tiến độ đăng ký & điểm danh sự kiện** và **phân bổ sự kiện theo 5 nhóm tiêu chí**.
  - **Quản lý sự kiện, Cấp mã QR & Đối chiếu điểm danh**: Tạo / chỉnh sửa / xóa sự kiện, xem & tải ảnh QR PNG, sao chép link điểm danh, tạo lại mã QR mới, **chốt điểm danh (khóa quét QR)**, **tải tệp CSV / Excel / link Google Sheets lên đối chiếu điểm danh** và tải danh sách sinh viên (.XLSX / .CSV).
  - **Xét duyệt phiếu điểm & Học kỳ**: Chỉ hiển thị phiếu đã gửi xét duyệt (ẩn bản nháp); khóa không cho sinh viên nộp lại sau khi đã phê duyệt; mở/đóng đợt đánh giá.
  - **Quản lý tài khoản & Phân quyền**: Tạo tài khoản, **chỉnh sửa thông tin tài khoản** (chỉ `admin`), đổi vai trò (`Sinh viên` / `Ban tổ chức` / `Quản trị viên`), khóa hoặc mở khóa tài khoản.
  - **Nhật ký bảo mật**: Tách 2 mục riêng — **Nhật ký Admin & Ban tổ chức** và **Rà soát tài khoản Sinh viên** (đều có thanh tìm kiếm theo tên tài khoản / email / hành động và bộ lọc theo khoảng ngày tháng).
- **Hồ sơ & Đổi ảnh đại diện (`/profile`)**:
  - Tất cả tài khoản đều có thể đổi mật khẩu và tải lên ảnh đại diện (Avatar) kèm khung xem trước, kéo căn vị trí, thu phóng và xoay trước khi xác nhận; quyền sửa thông tin cá nhân chỉ dành cho Admin.
- **Trợ lý AI Chatbot (Gemini 3.5 Flash-Lite)**:
  - Nút nổi **Trợ lý AI** ở góc dưới phải (tự điều chỉnh vị trí trên Mobile Web) luôn sẵn sàng trên mọi trang sau khi đăng nhập.
  - Tự động điều chỉnh năng lực & gợi ý nhanh theo vai trò: **Admin** (rà soát bảo mật từ nhật ký & báo cáo trực tiếp), **Ban tổ chức** (hỏi kỹ thông tin, xác nhận và tạo sự kiện kèm thẻ mã QR ngay trong khung chat), **Sinh viên** (gợi ý hoạt động đang mở phù hợp & xem tình hình ĐRL), cùng hướng dẫn sử dụng trang web cho mọi người dùng.
- **Tối ưu hiệu năng (Code Splitting & Lazy Loading)**:
  - Tải lười (`React.lazy` + `Suspense`) toàn bộ 9 trang trong `App.jsx`, widget `AiChatbotWidget`, các modal nặng (`QrScannerModal`, `RegistrationsModal`, `AttendanceImportModal`, `AvatarUploadModal`) và **dynamic import** cho module xuất Excel/CSV trên `DashboardPage`.
  - Cấu hình `manualChunks` trong `vite.config.js` tách gọn 4 vendor chunk ổn định (`react-vendor`, `icons-vendor`, `qr-vendor`, `excel-vendor`), giúp **bundle khởi đầu giảm từ ~1,770 KB (~588 KB gzip) xuống chỉ ~17 KB entry (~6.3 KB gzip)** — các thư viện nặng như Excel/QR chỉ tải khi người dùng mở đúng tính năng.

---

## Cấu trúc thư mục

```text
frontend/
├── .github/
│   └── workflows/
│       └── deploy.yml                # GitHub Actions tự động build & deploy lên GitHub Pages
├── public/
│   ├── hce-logo.svg                  # Logo Trường Cao Đẳng Kinh Tế TP.HCM (HCE)
│   └── manifest.webmanifest          # Cấu hình PWA cho Mobile Web
├── src/
│   ├── api/
│   │   └── client.js                 # Fetch wrapper (credentials: include, Bearer fallback, CSRF & timeout)
│   ├── components/
│   │   ├── AiChatbotWidget.jsx       # Widget Trợ lý AI (lazy-loaded, Gemini 3.5 Flash-Lite) truy vấn CSDL & thẻ QR
│   │   ├── AttendanceImportModal.jsx # Modal đối chiếu điểm danh CSV / Excel / Google Sheets (lazy-loaded)
│   │   ├── AvatarUploadModal.jsx     # Tải ảnh đại diện có xem trước, kéo căn chỉnh, thu phóng & xoay (lazy-loaded)
│   │   ├── Layout.jsx                # Sidebar Desktop, Topbar, Mobile Bottom Nav & Suspense cho AiChatbotWidget
│   │   ├── ProtectedRoute.jsx        # Bảo vệ route theo trạng thái đăng nhập & vai trò (kèm màn hình chờ HCE)
│   │   ├── QrScannerModal.jsx        # Quét mã QR bằng camera (html5-qrcode) & nhập tay (lazy-loaded)
│   │   ├── RegistrationsModal.jsx    # Danh sách SV đăng ký & xuất Excel (.XLSX checkbox) / .CSV (lazy-loaded)
│   │   ├── SchoolLogo.jsx            # Component hiển thị logo HCE
│   │   └── StatusBadge.jsx           # Badge trạng thái phiếu, xếp loại ĐRL & vai trò
│   ├── context/
│   │   └── AuthContext.jsx           # Trạng thái đăng nhập, timeout khởi tạo phiên & Toast notifications
│   ├── pages/
│   │   ├── ActivitiesPage.jsx        # Sự kiện: tạo/sửa/xóa, cấp QR, chốt điểm danh, đối chiếu & quét QR
│   │   ├── AdminReviewsPage.jsx      # Xét duyệt phiếu điểm (ẩn bản nháp) & quản lý học kỳ
│   │   ├── AdminSecurityPage.jsx     # Nhật ký bảo mật 2 tab kèm tìm kiếm & lọc theo ngày tháng
│   │   ├── AdminUsersPage.jsx        # Quản lý, tạo, sửa thông tin, phân quyền & khóa tài khoản
│   │   ├── AuthPage.jsx              # Đăng nhập & tạo tài khoản (@kthcm.edu.vn)
│   │   ├── CheckInPage.jsx           # Trang tự động điểm danh khi quét QR từ camera điện thoại
│   │   ├── DashboardPage.jsx         # Tổng quan riêng 3 vai trò (đồ thị Kém → Xuất sắc, tiến độ sự kiện, dynamic export)
│   │   ├── ProfilePage.jsx           # Hồ sơ cá nhân, đổi ảnh đại diện & đổi mật khẩu
│   │   └── SelfEvaluationPage.jsx    # Tự đánh giá 5 nhóm tiêu chí (tự động lưu nháp & khóa khi đã duyệt)
│   ├── styles/
│   │   └── theme.css                 # Hệ thống thiết kế tông trắng, font Open Sans, Chatbot & Mobile Web
│   ├── utils/
│   │   ├── dateFormat.js             # Chuẩn hóa định dạng ngày tổ chức sự kiện sang dd/mm/yy
│   │   └── excelExport.js            # Xuất Excel định dạng đẹp (native checkbox .xlsx), CSV & đọc file đối chiếu
│   ├── App.jsx                       # Khai báo Routes (React.lazy + Suspense), AppErrorBoundary & basename resolver
│   └── main.jsx                      # Điểm khởi chạy React 19
├── .env.example                      # Mẫu biến môi trường VITE_API_URL
├── .env.production                   # Cấu hình sẵn URL Backend Render cho bản production
├── .gitignore
├── index.html                        # Nhúng Google Fonts Open Sans, favicon HCE & PWA meta tags
├── package.json
├── package-lock.json
├── README.md
├── vercel.json                       # Rewrite SPA cho React Router khi deploy Vercel
└── vite.config.js                    # Cấu hình base path, manualChunks vendor splitting, proxy /api & host: true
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
- **Quản trị viên (`admin`):** `admin@kthcm.edu.vn` / `Admin@123456`
- **Ban tổ chức (`creator`):** `creator@kthcm.edu.vn` / `Creator@123456`
- **Sinh viên (`user`):** `sv001@kthcm.edu.vn` / `Student@123`
