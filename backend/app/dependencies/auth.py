"""
FastAPI dependencies cho xác thực và phân quyền 3 vai trò:
- sinhvien
- giangvien
- quantrivien
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.v2 import NguoiDung
from app.utils.security import decode_access_token

bearer_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> NguoiDung:
    """Giải mã JWT và trả về NguoiDung đang đăng nhập."""
    token = credentials.credentials
    payload = decode_access_token(token)

    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token không hợp lệ hoặc đã hết hạn.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    manguoidung: str | None = payload.get("sub")
    if not manguoidung:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token không chứa thông tin người dùng.",
        )

    user = db.get(NguoiDung, manguoidung)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Tài khoản không tồn tại.",
        )

    if user.trangthai != "hoatdong":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
        )

    return user


def require_roles(*allowed_roles: str):
    """Tạo dependency kiểm tra quyền nằm trong danh sách allowed_roles."""

    def _checker(current_user: NguoiDung = Depends(get_current_user)) -> NguoiDung:
        if current_user.quyen not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Bạn không có quyền thực hiện thao tác này.",
            )
        return current_user

    return _checker


require_sinhvien = require_roles("sinhvien")
require_giangvien = require_roles("giangvien")
require_quantrivien = require_roles("quantrivien")

# Alias tương thích tên cũ
require_student = require_sinhvien
require_lecturer = require_giangvien
require_admin = require_quantrivien
