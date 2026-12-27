"""Pydantic schemas cho Thông báo hệ thống."""

from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class StudentNotificationResponse(BaseModel):
    matb: int
    tieudetb: str
    noidungtb: str
    thoidiemtb: datetime
    doituongnhan: str = Field(..., description="'tatca' | 'sinhvien' | 'giangvien' | 'canhan'")
    trangthai: str = Field(..., description="'hienthi' | 'an'")

    model_config = ConfigDict(from_attributes=True)


# Giữ lại các schema cũ tạm thời để tránh vỡ file admin cũ chưa chuyển đổi
class NotificationBase(BaseModel):
    user_id: int | None = None
    title: str = Field(..., max_length=200)
    content_notification: str
    notification_type: str = "survey"


class NotificationCreate(NotificationBase):
    pass


class NotificationUpdate(BaseModel):
    title: str | None = None
    content_notification: str | None = None
    notification_type: str | None = None


class NotificationResponse(NotificationBase):
    notification_id: int
    is_read: bool
    created_notification: datetime

    model_config = ConfigDict(from_attributes=True)
