"""Nghiệp vụ Hồ sơ sinh viên & Đổi mật khẩu (CSDL mới db_khaosathocphan)."""

from datetime import datetime
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.v2 import Khoa, Lop, NguoiDung
from app.schemas.student_profile import (
    StudentChangePassword,
    StudentProfileResponse,
    StudentProfileUpdate,
)
from app.utils.security import hash_password, verify_password


def get_student_profile(db: Session, manguoidung: str) -> StudentProfileResponse:
    """Lấy thông tin hồ sơ sinh viên kèm thông tin Lớp và Khoa."""
    user = db.get(NguoiDung, manguoidung)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tài khoản không tồn tại trên hệ thống.",
        )

    tenlop = None
    tenkhoa = None
    makhoa = user.makhoa

    if user.malop:
        lop = db.get(Lop, user.malop)
        if lop:
            tenlop = lop.tenlop
            if not makhoa:
                makhoa = lop.makhoa

    if makhoa:
        khoa = db.get(Khoa, makhoa)
        if khoa:
            tenkhoa = khoa.tenkhoa

    return StudentProfileResponse(
        manguoidung=user.manguoidung,
        tennguoidung=user.tennguoidung,
        email=user.email,
        quyen=user.quyen,
        sdt=user.sdt,
        url_anh=user.url_anh,
        trangthai=user.trangthai,
        malop=user.malop,
        tenlop=tenlop,
        makhoa=makhoa,
        tenkhoa=tenkhoa,
    )


def update_student_profile(
    db: Session,
    manguoidung: str,
    data: StudentProfileUpdate,
) -> StudentProfileResponse:
    """Cập nhật SĐT và ảnh đại diện của sinh viên."""
    user = db.get(NguoiDung, manguoidung)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tài khoản không tồn tại.",
        )

    updates = data.model_dump(exclude_unset=True)
    if "sdt" in updates:
        user.sdt = updates["sdt"].strip() if isinstance(updates["sdt"], str) else None
    if "url_anh" in updates:
        user.url_anh = updates["url_anh"]
    user.ngaycapnhat = datetime.now()

    db.commit()
    db.refresh(user)
    return get_student_profile(db, manguoidung)


def change_student_password(
    db: Session,
    manguoidung: str,
    data: StudentChangePassword,
) -> None:
    """Đổi mật khẩu tài khoản sinh viên."""
    user = db.get(NguoiDung, manguoidung)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tài khoản không tồn tại.",
        )

    if not verify_password(data.old_password, user.matkhau):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mật khẩu hiện tại không chính xác.",
        )

    if data.new_password != data.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mật khẩu mới và xác nhận mật khẩu không khớp.",
        )

    user.matkhau = hash_password(data.new_password)
    user.ngaycapnhat = datetime.now()
    db.commit()
