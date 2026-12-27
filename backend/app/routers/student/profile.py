"""Router Quản lý Hồ sơ & Đổi mật khẩu — Dành cho Sinh viên (db_khaosathocphan)."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_sinhvien
from app.models.v2 import NguoiDung
from app.schemas.student_profile import (
    StudentChangePassword,
    StudentProfileResponse,
    StudentProfileUpdate,
)
from app.services import student_profile_service

router = APIRouter(prefix="/student", tags=["Sinh viên - Hồ sơ cá nhân"])


@router.get(
    "/profile",
    response_model=StudentProfileResponse,
    summary="Xem thông tin hồ sơ cá nhân",
)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_profile_service.get_student_profile(db, current_user.manguoidung)


@router.put(
    "/profile",
    response_model=StudentProfileResponse,
    summary="Cập nhật SĐT hoặc ảnh đại diện",
)
def update_my_profile(
    body: StudentProfileUpdate,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_profile_service.update_student_profile(db, current_user.manguoidung, body)


@router.patch(
    "/change-password",
    status_code=status.HTTP_200_OK,
    summary="Đổi mật khẩu tài khoản sinh viên",
)
def change_password(
    body: StudentChangePassword,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    student_profile_service.change_student_password(db, current_user.manguoidung, body)
    return {"message": "Đổi mật khẩu thành công!"}
