"""Pydantic schemas cho Yêu cầu hỗ trợ của Sinh viên (CSDL mới db_khaosathocphan)."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class StudentContactCreate(BaseModel):
    loaiyc: str = Field(..., max_length=100, description="Loại yêu cầu hỗ trợ")
    tieudeyc: str = Field(..., max_length=200, description="Tiêu đề yêu cầu")
    noidungyc: str = Field(..., description="Nội dung chi tiết")


class StudentContactResponse(BaseModel):
    mayc: int
    loaiyc: str
    tieudeyc: str
    noidungyc: str
    thoidiemyc: datetime
    trangthaixuly: str = Field(..., description="'cho_xu_ly' | 'dang_xu_ly' | 'da_xu_ly'")
    thoidiemxuly: datetime | None = None
    noidungphanhoi: str | None = None

    model_config = ConfigDict(from_attributes=True)
