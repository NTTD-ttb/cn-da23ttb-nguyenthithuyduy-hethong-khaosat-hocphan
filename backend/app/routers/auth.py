"""
Router xác thực: đăng nhập và đăng xuất cho 3 vai trò (sinhvien, giangvien, quantrivien).
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.v2 import NguoiDung
from app.schemas.auth import LoginRequest, TokenResponse
from app.utils.security import create_access_token, verify_password

router = APIRouter(prefix="/auth", tags=["Xác thực"])


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Đăng nhập (3 nhóm người dùng)",
    description="Nhận email hoặc mã người dùng (MSSV / Mã GV / Mã Admin) và mật khẩu, trả về JWT access token.",
)
def login(body: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    identifier = body.email.strip()

    user = (
        db.query(NguoiDung)
        .filter(
            or_(
                NguoiDung.email == identifier,
                NguoiDung.manguoidung == identifier,
            )
        )
        .first()
    )

    if user is None or not verify_password(body.password, user.matkhau):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email/mã người dùng hoặc mật khẩu không đúng.",
        )

    if user.trangthai != "hoatdong":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
        )

    token = create_access_token(
        data={"sub": user.manguoidung, "quyen": user.quyen}
    )

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        manguoidung=user.manguoidung,
        tennguoidung=user.tennguoidung,
        quyen=user.quyen,
    )


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Đăng xuất",
    description="JWT là stateless nên server không cần làm gì. Client tự xoá token.",
)
def logout() -> None:
    return None
