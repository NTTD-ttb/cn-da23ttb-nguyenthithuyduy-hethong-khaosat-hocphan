"""Pydantic schemas cho Hồ sơ sinh viên và Đổi mật khẩu (CSDL mới db_khaosathocphan)."""

from pydantic import BaseModel, ConfigDict, Field


class StudentProfileResponse(BaseModel):
    manguoidung: str
    tennguoidung: str
    email: str
    quyen: str
    sdt: str | None = None
    url_anh: str | None = None
    trangthai: str
    malop: str | None = None
    tenlop: str | None = None
    makhoa: str | None = None
    tenkhoa: str | None = None

    model_config = ConfigDict(from_attributes=True)


class StudentProfileUpdate(BaseModel):
    """Sinh viên chỉ được sửa SĐT và ảnh đại diện."""

    sdt: str | None = Field(None, max_length=15, description="Số điện thoại liên hệ")
    url_anh: str | None = Field(None, description="Đường dẫn ảnh đại diện")


class StudentChangePassword(BaseModel):
    old_password: str = Field(..., min_length=6, description="Mật khẩu hiện tại")
    new_password: str = Field(..., min_length=6, description="Mật khẩu mới")
    confirm_password: str = Field(..., min_length=6, description="Xác nhận lại mật khẩu mới")
