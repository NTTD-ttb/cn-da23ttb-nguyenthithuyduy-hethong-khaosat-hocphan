r"""
Điểm khởi chạy (entry point) của backend FastAPI.

Cách chạy (từ thư mục backend/):
    .\.venv\Scripts\Activate.ps1
    uvicorn app.main:app --reload --port 8000

Tài liệu API tự sinh: http://127.0.0.1:8000/docs
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import auth, system
from app.routers.student import (
    contact as student_contact,
    notifications as student_notifications,
    profile as student_profile,
    stats as student_stats,
    surveys as student_surveys,
)

# TODO: Tạm ẩn các router Admin cũ (CSDL v1 HeThongKhaoSat) để server khởi động sạch
# trên CSDL mới `db_khaosathocphan`. Sẽ mở lại từng router sau khi chuyển đổi sang v2.
# from app.routers.admin import (
#     faculties,
#     student_classes,
#     lecturers,
#     courses,
#     course_sections,
#     academic_terms,
#     users,
#     import_data,
#     training_data_imports,
#     survey_templates,
#     survey_campaigns,
#     survey_progress,
#     dashboard,
#     notifications,
#     nlp_analysis,
#     contact as admin_contact,
# )

app = FastAPI(
    title="Hệ thống khảo sát học phần (v2)",
    description="API thu thập và phân tích thông minh phản hồi của sinh viên (CSDL db_khaosathocphan).",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Router Hệ thống & Xác thực (3 vai trò: sinhvien, giangvien, quantrivien) ---
app.include_router(system.router)
app.include_router(auth.router)

# --- Router Phân hệ Sinh viên (đã chuyển đổi sang db_khaosathocphan) ---
app.include_router(student_profile.router)
app.include_router(student_surveys.router)
app.include_router(student_stats.router)
app.include_router(student_contact.router)
app.include_router(student_notifications.router)

# TODO: Đăng ký lại các router Admin & bổ sung router Giảng viên ở bước tiếp theo.
