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
from app.routers.admin_v2 import (
    campaigns as admin_campaigns,
    dashboard as admin_dashboard,
    enrollments as admin_enrollments,
    faculties_classes as admin_faculties_classes,
    question_banks as admin_question_banks,
    results as admin_results,
    support as admin_support,
    terms_courses as admin_terms_courses,
    users as admin_users,
)
from app.routers.lecturer import (
    courses as lecturer_courses,
    notifications as lecturer_notifications,
    profile as lecturer_profile,
    results as lecturer_results,
)
from app.routers.student import (
    contact as student_contact,
    notifications as student_notifications,
    profile as student_profile,
    stats as student_stats,
    surveys as student_surveys,
)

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

# --- Hệ thống & Xác thực (3 vai trò: sinhvien, giangvien, quantrivien) ---
app.include_router(system.router)
app.include_router(auth.router)

# --- Phân hệ Sinh viên ---
app.include_router(student_profile.router)
app.include_router(student_surveys.router)
app.include_router(student_stats.router)
app.include_router(student_contact.router)
app.include_router(student_notifications.router)

# --- Phân hệ Giảng viên ---
app.include_router(lecturer_profile.router)
app.include_router(lecturer_notifications.router)
app.include_router(lecturer_courses.router)
app.include_router(lecturer_results.router)

# --- Phân hệ Quản trị viên v2 ---
app.include_router(admin_dashboard.router)
app.include_router(admin_faculties_classes.router)
app.include_router(admin_users.router)
app.include_router(admin_terms_courses.router)
app.include_router(admin_enrollments.router)
app.include_router(admin_question_banks.router)
app.include_router(admin_campaigns.router)
app.include_router(admin_results.router)
app.include_router(admin_support.router)
