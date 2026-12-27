"""Router Hồ sơ & Đổi mật khẩu — Dành cho Giảng viên."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_giangvien
from app.models.v2 import NguoiDung
from app.schemas.lecturer import (
    LecturerChangePassword,
    LecturerProfileResponse,
    LecturerProfileUpdate,
)
from app.services import lecturer_service

router = APIRouter(prefix="/lecturer", tags=["Giảng viên - Hồ sơ cá nhân"])


@router.get("/profile", response_model=LecturerProfileResponse, summary="Xem hồ sơ giảng viên")
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.get_lecturer_profile(db, current_user.manguoidung)


@router.put("/profile", response_model=LecturerProfileResponse, summary="Cập nhật SĐT / ảnh đại diện")
def update_my_profile(
    body: LecturerProfileUpdate,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.update_lecturer_profile(db, current_user.manguoidung, body)


@router.patch("/change-password", status_code=status.HTTP_200_OK, summary="Đổi mật khẩu")
def change_password(
    body: LecturerChangePassword,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    lecturer_service.change_lecturer_password(db, current_user.manguoidung, body)
    return {"message": "Đổi mật khẩu thành công!"}
