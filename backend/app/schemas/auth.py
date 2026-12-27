"""
Pydantic schemas cho xác thực (3 nhóm người dùng: sinhvien, giangvien, quantrivien).
"""

from pydantic import BaseModel


class LoginRequest(BaseModel):
    """Body của POST /auth/login — hỗ trợ đăng nhập bằng email hoặc manguoidung."""

    email: str
    password: str


class TokenResponse(BaseModel):
    """Response trả về sau khi đăng nhập thành công."""

    access_token: str
    token_type: str = "bearer"
    manguoidung: str
    tennguoidung: str
    quyen: str  # "sinhvien" | "giangvien" | "quantrivien"


class TokenPayload(BaseModel):
    """Thông tin được giải mã từ JWT payload (dùng nội bộ)."""

    sub: str  # manguoidung
    quyen: str
    exp: int
