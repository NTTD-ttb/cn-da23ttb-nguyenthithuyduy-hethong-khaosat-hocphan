"""Router Thông báo — Dành cho Giảng viên."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_giangvien
from app.models.v2 import NguoiDung
from app.schemas.lecturer import LecturerNotificationItem
from app.services import lecturer_service

router = APIRouter(prefix="/lecturer/notifications", tags=["Giảng viên - Thông báo"])


@router.get("/", response_model=list[LecturerNotificationItem], summary="Danh sách thông báo")
def list_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1),
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.get_lecturer_notifications(
        db, current_user.manguoidung, skip, limit
    )


@router.get("/{matb}", response_model=LecturerNotificationItem, summary="Chi tiết thông báo")
def get_notification_detail(
    matb: int,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.get_lecturer_notification_detail(
        db, matb, current_user.manguoidung
    )
