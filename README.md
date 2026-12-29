# Hệ thống Thu thập và Phân tích Thông minh Phản hồi của Sinh viên về Học phần Đã học

> **Tên đề tài:** Hệ thống thu thập và phân tích thông minh phản hồi của sinh viên về học phần đã học  
> **Đơn vị thực hiện:** Trường Kỹ thuật và Công nghệ – Đại học Trà Vinh  
> **Giảng viên hướng dẫn:** TS. Nguyễn Nhứt Lam  
> **Sinh viên thực hiện:** Nguyễn Thị Thúy Duy  
> **MSSV:** `110123081`  
> **Lớp:** `DA23TTB`

---

## Mục lục

- [1. Giới thiệu tổng quan](#1-giới-thiệu-tổng-quan)
- [2. Công nghệ và mô hình AI sử dụng](#2-công-nghệ-và-mô-hình-ai-sử-dụng)
- [3. Các chức năng đã hoàn thành](#3-các-chức-năng-đã-hoàn-thành)
- [4. Cơ sở dữ liệu (`db_khaosathocphan`)](#4-cơ-sở-dữ-liệu-db_khaosathocphan)
- [5. Cấu trúc thư mục dự án](#5-cấu-trúc-thư-mục-dự-án)
- [6. Hướng dẫn cài đặt và chạy hệ thống](#6-hướng-dẫn-cài-đặt-và-chạy-hệ-thống)
- [7. Tài khoản mẫu để kiểm thử](#7-tài-khoản-mẫu-để-kiểm-thử)
- [8. Nhật ký tiến độ cập nhật](#8-nhật-ký-tiến-độ-cập-nhật)
- [9. Quy ước phát triển và bảo mật](#9-quy-ước-phát-triển-và-bảo-mật)

---

## 1. Giới thiệu tổng quan

Hệ thống là ứng dụng web hỗ trợ quy trình thu thập ý kiến đánh giá học phần của sinh viên sau mỗi học kỳ, đồng thời tự động phân tích phản hồi dạng văn bản mở bằng Xử lý ngôn ngữ tự nhiên (NLP) và tổng hợp gợi ý cải thiện giảng dạy bằng mô hình ngôn ngữ lớn (Gemini AI).

Hệ thống được thiết kế cho **3 nhóm người dùng** với phân quyền độc lập qua JWT:

1. **Sinh viên (`/login`):** Thực hiện khảo sát các học phần đã đăng ký (lưu nháp hoặc nộp chính thức), theo dõi lịch sử, xuất phiếu chứng nhận hoàn thành khảo sát và gửi yêu cầu hỗ trợ.
2. **Giảng viên (`/giangvien/login`):** Theo dõi danh sách học phần phụ trách, xem kết quả đánh giá định lượng theo từng phần của bộ câu hỏi, biểu đồ cảm xúc – chủ đề (ẩn danh 100% thông tin sinh viên) và nhận đề xuất cải thiện giảng dạy từ Gemini AI.
3. **Quản trị viên (`/admin/login`):** Quản trị toàn bộ danh mục đào tạo (Khoa, Lớp, Người dùng, Học kỳ, Học phần, Đăng ký học phần qua Excel/CSV), quản lý Bộ câu hỏi khảo sát, tạo/mở/đóng Đợt khảo sát, vận hành pipeline NLP, đối chiếu kết quả đa chiều và phản hồi yêu cầu hỗ trợ/thông báo.

---

## 2. Công nghệ và mô hình AI sử dụng

| Thành phần | Công nghệ / Thư viện | Ghi chú |
|---|---|---|
| **Frontend** | React `19.3`, Vite `8.3`, Tailwind CSS `4.3` | Giao diện 3 cổng Sinh viên / Giảng viên / Quản trị |
| **Biểu đồ & Điều hướng** | Chart.js `4.6` (`react-chartjs-2`), React Router `7.18`, Axios, Lucide React | Biểu đồ vành khuyên, cột ngang xếp chồng, phân trang dữ liệu |
| **Backend API** | Python `3.12+`, FastAPI, Uvicorn, SQLAlchemy `2.1+`, Pydantic Settings | Kiến trúc phân tách `routers` / `services` / `schemas` / `models` |
| **Cơ sở dữ liệu** | PostgreSQL `17` (`psycopg[binary]`) | Database `db_khaosathocphan` gồm 17 bảng |
| **Xác thực & Bảo mật** | JWT (`python-jose`), Bcrypt (`passlib[bcrypt]`) | Phân quyền `sinhvien`, `giangvien`, `quantrivien` |
| **Xử lý tệp Excel/CSV** | `pandas`, `openpyxl`, `xlrd`, `python-multipart` | Import người dùng, học phần, đăng ký học phần & tải file mẫu `.xlsx` |
| **Tiền xử lý NLP** | `underthesea` (`word_tokenize`), từ điển teencode (`text_cleaner.py`) | Chuẩn hóa Unicode NFC, sửa từ viết tắt, lọc câu không mang ý kiến |
| **Phân tích cảm xúc** | PhoBERT (`wonrax/phobert-base-vietnamese-sentiment`) | Phân loại 3 nhãn: `Tích cực`, `Trung tính`, `Tiêu cực` |
| **Phân loại chủ đề** | mDeBERTa-v3 Zero-shot (`MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7`) | Phân loại đa nhãn theo 7 chủ đề trong `danhmuc_chude` |
| **Gợi ý cải thiện (LLM)** | Google Gemini API (`gemini-3.1-flash-lite`, fallback `gemini-3-flash-preview` / Rule-based) | Tổng hợp số liệu & nhận xét ẩn danh thành đề xuất hành động cụ thể |

---

## 3. Các chức năng đã hoàn thành

### 3.1. Phân hệ Sinh viên
- [x] Đăng nhập bằng Email hoặc MSSV, tự động điều hướng theo quyền.
- [x] Trang chủ (`StudentHomePage`): banner chào mừng, danh sách 3 khảo sát gần đây, thông báo từ Nhà trường phân trang (2 thông báo/trang) kèm popup xem chi tiết, và tài liệu hướng dẫn khảo sát tương tác (`huong-dan-khao-sat-sinh-vien.html`).
- [x] Danh sách & Thực hiện khảo sát (`SurveyListPage`, `SurveyDetailPage`):
  - Lọc theo từ khóa, học kỳ, trạng thái (`Chưa thực hiện`, `Đang làm dở`, `Đã hoàn thành`, `Đã hết hạn`).
  - Biểu mẫu gom nhóm theo `Phần` → `Nhóm câu hỏi`, hỗ trợ 3 loại câu hỏi: mức độ đồng ý (1–5), khối lượng/thời lượng học tập (1–5) và ý kiến đóng góp mở (`tuluan`).
  - Hỗ trợ **Lưu nháp** (`nhap`) và **Gửi phiếu** (`da_gui`), tự động kích hoạt phân tích NLP nền ngay khi sinh viên nộp bài.
- [x] Lịch sử & Chứng nhận (`StudentStatsPage`): thống kê số học phần đã hoàn thành theo học kỳ và xuất phiếu chứng nhận hoàn thành khảo sát.
- [x] Hỗ trợ & Tài khoản (`StudentSupportPage`, `StudentProfilePage`): gửi yêu cầu hỗ trợ, theo dõi trạng thái xử lý & phản hồi của Quản trị viên; cập nhật thông tin cá nhân, URL ảnh đại diện và đổi mật khẩu.

### 3.2. Phân hệ Giảng viên
- [x] Trang đăng nhập riêng tại `/giangvien/login`.
- [x] Trang chủ (`LecturerHomePage`) kèm banner, thông báo phân trang (5 mục/trang) và trang xem chi tiết thông báo (`LecturerNotificationDetailPage`).
- [x] Danh sách học phần phụ trách (`LecturerCoursesPage`): hiển thị mã học phần, tên học phần, mã lớp tách từ mã học phần (vd: `DA23TTB_12627_01`), học kỳ, năm học, sĩ số và số phiếu đã thu.
- [x] Kết quả khảo sát & Gợi ý AI (`LecturerResultsPage`):
  - Lọc theo học kỳ và học phần phụ trách.
  - **Mục 1 – Đánh giá định lượng:** Hiển thị động theo từng phần trong bộ câu hỏi (thang mức độ đồng ý 1–5 và thang phân bố thời lượng học tập 5 mức).
  - **Mục 2 – Phân tích phản hồi văn bản (ẩn danh 100%):** Biểu đồ vành khuyên phân bố cảm xúc (PhoBERT), biểu đồ cột ngang xếp chồng theo 7 chủ đề (mDeBERTa-v3), và nút tạo đề xuất cải thiện bằng Gemini AI.
- [x] Cài đặt tài khoản giảng viên (`LecturerProfilePage`).

### 3.3. Phân hệ Quản trị viên
- [x] Trang đăng nhập riêng tại `/admin/login`.
- [x] Tổng quan (`DashboardPage`): thống kê người dùng/học phần, đợt khảo sát đang mở, tỷ lệ hoàn thành khảo sát, yêu cầu hỗ trợ chờ xử lý, phân bố cảm xúc toàn hệ thống và danh sách đợt gần đây.
- [x] Quản lý Khoa và Lớp (`FacultyClassPage`): thêm, sửa, xóa khoa và lớp hành chính.
- [x] Quản lý Người dùng (`UserManagementPage`): tìm kiếm, lọc theo vai trò/khoa/lớp, xem chi tiết, thêm/sửa/xóa, đặt lại mật khẩu, import Excel/CSV hàng loạt và tải file mẫu `.xlsx` tiếng Việt có dấu.
- [x] Quản lý Học kỳ và Học phần (`TermCoursePage`): CRUD học kỳ, CRUD học phần theo học kỳ, import Excel/CSV học phần và tải file mẫu `.xlsx`.
- [x] Nhập dữ liệu Đăng ký học phần (`EnrollmentImportPage`): upload file 2 cột (Mã học phần, MSSV), xem trước đối soát (phân trang 10 dòng/trang), xác nhận import và tự động quay về bước tải file ban đầu sau khi hoàn tất.
- [x] Quản lý Bộ câu hỏi khảo sát (`QuestionBankPage`): quản lý bộ câu hỏi và câu hỏi gom nhóm 2 cấp (`Phần` → `Nhóm câu hỏi`), lọc nhanh theo từng phần.
- [x] Quản lý Đợt khảo sát (`SurveyCampaignPage`): xem trước các học phần có sinh viên đăng ký theo học kỳ, tạo/sửa/xóa đợt, chuyển trạng thái nhanh (**Mở đợt / Đóng đợt / Mở lại đợt**), theo dõi tiến độ thu thập phiếu.
- [x] Kết quả & Phân tích AI (`NlpAnalysisPage`): lọc 5 chiều (Học kỳ, Đợt khảo sát, Khoa, Giảng viên, Học phần), kích hoạt chạy NLP pipeline cho các phiếu chưa phân tích/lỗi, bảng so sánh theo Giảng viên / theo Học phần (phân trang 5 dòng/trang), Phiếu đánh giá chi tiết học phần, Gemini AI và danh sách phản hồi văn bản ẩn danh (phân trang 10 dòng/trang).
- [x] Thông báo và Hỗ trợ (`SupportRequestPage`): tạo/sửa/ẩn-hiện/xóa thông báo, xem & phản hồi yêu cầu hỗ trợ sinh viên (kèm mẫu phản hồi nhanh, phân trang 6 mục/trang).

---

## 4. Cơ sở dữ liệu (`db_khaosathocphan`)

Script khởi tạo đặt tại [`backend/database/schema_v2.sql`](backend/database/schema_v2.sql) gồm **17 bảng** chia làm 4 nhóm:

| Nhóm | Số bảng | Danh sách bảng |
|---|---|---|
| **1. Người dùng & Đào tạo** | 6 | `khoa`, `lop`, `nguoidung`, `hocky`, `hocphan`, `dangkyhocphan` |
| **2. Khảo sát** | 3 | `bocauhoi`, `cauhoi`, `dotkhaosat` |
| **3. Phản hồi & NLP** | 6 | `phanhoi`, `cautraloi`, `danhmuc_camxuc`, `danhmuc_chude`, `ketqua_camxuc`, `cautraloi_chude` |
| **4. Hỗ trợ & Thông báo** | 2 | `yeucauhotro`, `thongbao` |

---

## 5. Cấu trúc thư mục dự án

```text
Hethongkhaosat/
├── backend/
│   ├── app/
│   │   ├── main.py                      # Điểm khởi chạy FastAPI, CORS & gắn toàn bộ router
│   │   ├── core/
│   │   │   ├── config.py                # Đọc biến môi trường từ backend/.env
│   │   │   └── database.py              # SQLAlchemy engine, SessionLocal, Base, get_db()
│   │   ├── dependencies/
│   │   │   └── auth.py                  # Kiểm tra JWT & phân quyền 3 vai trò
│   │   ├── models/
│   │   │   └── v2.py                    # ORM models cho 17 bảng db_khaosathocphan
│   │   ├── schemas/                     # Pydantic schemas (auth, student_*, lecturer, admin_v2)
│   │   ├── routers/
│   │   │   ├── system.py                # GET / và GET /api/health
│   │   │   ├── auth.py                  # POST /auth/login
│   │   │   ├── student/                 # profile, surveys, stats, contact, notifications
│   │   │   ├── lecturer/                # profile, notifications, courses, results
│   │   │   └── admin_v2/                # dashboard, faculties_classes, users, terms_courses,
│   │   │                                # enrollments, question_banks, campaigns, results, support
│   │   ├── services/                    # Tầng nghiệp vụ & Gemini recommendation service
│   │   ├── nlp/
│   │   │   ├── pipeline.py              # Pipeline phân tích đơn lẻ & hàng loạt cho db_khaosathocphan
│   │   │   ├── preprocessing/           # text_cleaner.py (NFC, teencode, lọc vô nghĩa)
│   │   │   ├── sentiment/               # phobert_sentiment.py & evaluate.py
│   │   │   ├── topic/                   # topic_classifier.py (mDeBERTa-v3 zero-shot 7 chủ đề)
│   │   │   └── datasets/                # student_feedbacks.csv (dữ liệu đánh giá thực nghiệm)
│   │   └── utils/                       # security.py (JWT/bcrypt), excel_v2.py (import/template .xlsx)
│   ├── database/
│   │   ├── schema_v2.sql                # Script tạo 17 bảng trong PostgreSQL
│   │   ├── seed_v2.sql                  # Dữ liệu mẫu chuẩn cho db_khaosathocphan
│   │   └── seed_v2.py                   # Reset & seed dữ liệu kèm băm mật khẩu bcrypt
│   ├── storage/                         # uploads/, exports/, avatars/ (không commit dữ liệu thật)
│   ├── tests/                           # unit/, integration/, fixtures/
│   ├── requirements.txt                 # Thư viện Python Backend & NLP
│   └── .env.example                     # File mẫu cấu hình môi trường
├── frontend/
│   ├── public/
│   │   └── huong-dan-khao-sat-sinh-vien.html  # Tài liệu hướng dẫn khảo sát tương tác cho SV
│   ├── src/
│   │   ├── api/axiosClient.js           # Cấu hình Axios + gắn Bearer token
│   │   ├── contexts/AuthContext.jsx     # Lưu phiên đăng nhập & phân quyền
│   │   ├── layouts/                     # StudentLayout, LecturerLayout, AdminLayout
│   │   ├── pages/
│   │   │   ├── auth/                    # LoginPage, LecturerLoginPage, AdminLoginPage
│   │   │   ├── student/                 # Trang chủ, Danh sách/Làm bài KS, Lịch sử, Hỗ trợ, Cá nhân
│   │   │   ├── lecturer/                # Trang chủ, Thông báo, Học phần, Kết quả & AI, Tài khoản
│   │   │   └── admin/                   # Tổng quan, Khoa/Lớp, Người dùng, Học kỳ/HP, Import ĐK,
│   │   │                                # Bộ câu hỏi, Đợt khảo sát, Phân tích NLP/AI, Thông báo/Hỗ trợ
│   │   └── routes/ProtectedRoute.jsx    # Bảo vệ route theo vai trò người dùng
│   ├── package.json
│   └── .env.example                     # VITE_API_BASE_URL=http://localhost:8000
├── docs/                                # Tài liệu thiết kế & hướng dẫn khảo sát
├── progress-report/                     # Báo cáo tiến độ đồ án
├── thesis/                              # Tài liệu báo cáo khóa luận / đồ án chuyên ngành
└── README.md
```

---

## 6. Hướng dẫn cài đặt và chạy hệ thống

### 6.1. Yêu cầu môi trường
- **Python:** `3.12+`
- **PostgreSQL:** `17` (kèm pgAdmin 4 hoặc `psql`)
- **Node.js:** `20+` và `npm`
- **Kết nối Internet** ở lần đầu chạy NLP để tải trọng số PhoBERT và mDeBERTa-v3 từ Hugging Face về bộ nhớ đệm máy, và khi gọi Gemini API.

### 6.2. Khởi tạo Cơ sở dữ liệu (`db_khaosathocphan`)
1. Tạo database mới tên **`db_khaosathocphan`** trên PostgreSQL (pgAdmin 4).
2. Chạy script tạo bảng tại `backend/database/schema_v2.sql` trong Query Tool của `db_khaosathocphan`.

### 6.3. Cấu hình biến môi trường

**1. Backend (`backend/.env`):** Tạo file `backend/.env` (có thể copy từ `backend/.env.example` và cập nhật lại đúng thông tin bên dưới):

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=db_khaosathocphan
DB_USER=postgres
DB_PASSWORD=<mat_khau_postgres_cua_ban>

SECRET_KEY=<chuoi_bi_mat_jwt_ngau_nhien>
ACCESS_TOKEN_EXPIRE_MINUTES=60

GEMINI_API_KEY=<api_key_google_gemini_cua_ban>
GEMINI_MODEL=gemini-3.1-flash-lite

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

| Biến | Ý nghĩa | Mặc định trong `config.py` |
|---|---|---|
| `DB_HOST` / `DB_PORT` | Máy chủ & cổng PostgreSQL | `localhost` / `5432` |
| `DB_NAME` | Tên cơ sở dữ liệu | `db_khaosathocphan` |
| `DB_USER` / `DB_PASSWORD` | Tài khoản & mật khẩu PostgreSQL | `postgres` / *(tự điền)* |
| `SECRET_KEY` | Khóa ký JWT token | *(tự điền)* |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Thời hạn token đăng nhập (phút) | `60` |
| `GEMINI_API_KEY` | Khóa API Google Gemini (tùy chọn; thiếu sẽ fallback sang Rule-based) | *(tự điền)* |
| `GEMINI_MODEL` | Tên model Gemini sử dụng | `gemini-3.1-flash-lite` |
| `CORS_ORIGINS` | Danh sách origin frontend được phép gọi API | `http://localhost:5173,http://127.0.0.1:5173` |

**2. Frontend (`frontend/.env`):** Copy từ `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

### 6.4. Cài đặt, nạp dữ liệu mẫu & chạy Backend

Mở PowerShell tại thư mục gốc dự án (`Hethongkhaosat`):

```powershell
cd backend

# Tạo môi trường ảo (nếu chưa có) và kích hoạt
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Cài đặt thư viện
pip install -r requirements.txt

# Quay về thư mục gốc để nạp dữ liệu mẫu & mã hóa mật khẩu bcrypt
cd ..
backend\.venv\Scripts\python.exe backend\database\seed_v2.py

# Khởi động FastAPI server
cd backend
uvicorn app.main:app --reload --port 8000
```

Kiểm tra backend hoạt động:
- Swagger UI (tài liệu API): http://127.0.0.1:8000/docs
- Kiểm tra kết nối PostgreSQL: http://127.0.0.1:8000/api/health (trả về `"status": "ok"` và `"database": "connected"`).

### 6.5. Cài đặt & chạy Frontend

Mở một cửa sổ PowerShell mới:

```powershell
cd frontend
npm install
npm run dev
```

Truy cập trình duyệt theo địa chỉ Vite hiển thị (mặc định `http://localhost:5173`):
- Cổng Sinh viên: `http://localhost:5173/login`
- Cổng Giảng viên: `http://localhost:5173/giangvien/login`
- Cổng Quản trị viên: `http://localhost:5173/admin/login`

Build bản production (kiểm tra đóng gói):

```powershell
cd frontend
npm run build
```

### 6.6. Đánh giá mô hình NLP cảm xúc (tùy chọn)

Chạy script kiểm thử độ chính xác mô hình PhoBERT trên tập `backend/app/nlp/datasets/student_feedbacks.csv`:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python app/nlp/sentiment/evaluate.py
```

---

## 7. Tài khoản mẫu để kiểm thử

Sau khi chạy `backend/database/seed_v2.py`, toàn bộ tài khoản mẫu dùng chung mật khẩu **`123456`** (đã được băm bcrypt trong bảng `nguoidung`):

| Vai trò | Đường dẫn đăng nhập | Mã người dùng | Email đăng nhập | Ghi chú |
|---|---|---|---|---|
| **Quản trị viên** | `/admin/login` | `ADMIN01` | `admin@tvu.edu.vn` | Quản trị toàn hệ thống |
| **Giảng viên** | `/giangvien/login` | `GV001` | `nnlam@tvu.edu.vn` | Khoa CNTT (phụ trách Xử lý ảnh số) |
| **Giảng viên** | `/giangvien/login` | `GV002` | `tmhoang@tvu.edu.vn` | Khoa CNTT (phụ trách PTTKHT, Lập trình Web) |
| **Sinh viên** | `/login` | `110123081` | `110123081@st.tvu.edu.vn` | Lớp `DA23TTB` (chưa nộp khảo sát để test làm bài) |
| **Sinh viên** | `/login` | `110123082` | `110123082@st.tvu.edu.vn` | Lớp `DA23TTB` (có sẵn 1 phiếu mẫu `XLA_DA23TTB`) |
| **Sinh viên** | `/login` | `110123083` | `110123083@st.tvu.edu.vn` | Lớp `DA23TTD` |

---

## 8. Nhật ký tiến độ cập nhật

> *Mục này được duy trì và cập nhật xuyên suốt quá trình phát triển cho đến ngày bảo vệ đồ án.*

- **Giai đoạn 1 – Khởi tạo kiến trúc & CSDL:** Thiết kế CSDL `db_khaosathocphan` (17 bảng), dựng backend FastAPI + SQLAlchemy 2, xác thực JWT phân 3 quyền và script seed dữ liệu mẫu.
- **Giai đoạn 2 – Phân hệ Sinh viên:** Hoàn thiện quy trình xem danh sách, lưu nháp/nộp phiếu khảo sát 4 phần, trang lịch sử & xuất chứng nhận, trang hỗ trợ, tài liệu hướng dẫn khảo sát tương tác và đồng bộ giao diện tông Xanh ngọc – Bạc hà (`#167A59` / `#0B3B2C` / `#E5F4EC`).
- **Giai đoạn 3 – Tích hợp NLP & Phân hệ Giảng viên:** Chuyển đổi pipeline PhoBERT (`underthesea.word_tokenize` + `text_cleaner`) và mDeBERTa-v3 Zero-shot sang `db_khaosathocphan`; tích hợp Gemini API gợi ý cải thiện; hoàn thiện cổng Giảng viên.
- **Giai đoạn 4 – Phân hệ Quản trị viên & Chuẩn hóa giao diện:** Hoàn thiện CRUD Khoa/Lớp, Người dùng, Học kỳ/Học phần, Import đăng ký học phần, Bộ câu hỏi, Đợt khảo sát, Thống kê & Phân tích AI đa chiều, Thông báo & Hỗ trợ; bổ sung file mẫu `.xlsx` tiếng Việt và phân trang đầy đủ trên các bảng dữ liệu.
- **Kế tiếp (trước ngày báo cáo):**
  - [ ] Bổ sung unit test / integration test trong `backend/tests/`.
  - [ ] Hoàn thiện sơ đồ kiến trúc, ERD và tài liệu API trong thư mục `docs/` và báo cáo trong `thesis/`.
  - [ ] Kiểm thử toàn trình lại dữ liệu thực tế trước khi bảo vệ.

---

## 9. Quy ước phát triển và bảo mật

- `app/core/config.py` là nơi duy nhất đọc cấu hình từ `.env`; `app/core/database.py` là nơi duy nhất khởi tạo `engine`, `SessionLocal` và `Base`. Không import từ `app.main` vào router/service/model để tránh import vòng.
- **Không commit** file `.env`, API key (Gemini/JWT secret), mật khẩu CSDL hay dữ liệu cá nhân trong `backend/storage/*` (`uploads/`, `exports/`, `avatars/`).
- **Ẩn danh dữ liệu phản hồi:** Mọi kết quả thống kê, danh sách nhận xét văn bản và dữ liệu gửi sang Gemini AI ở cổng Giảng viên và Quản trị viên đều **tuyệt đối không kèm MSSV hay thông tin định danh sinh viên**.
