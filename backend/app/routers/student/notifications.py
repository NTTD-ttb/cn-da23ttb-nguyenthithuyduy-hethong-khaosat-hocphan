"""Router Xem Thông báo — Dành cho Sinh viên (db_khaosathocphan)."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_sinhvien
from app.models.v2 import NguoiDung
from app.schemas.notification import StudentNotificationResponse
from app.services import student_notif_service

router = APIRouter(prefix="/student/notifications", tags=["Sinh viên - Thông báo"])


@router.get(
    "/",
    response_model=list[StudentNotificationResponse],
    summary="Xem danh sách thông báo hiển thị cho sinh viên",
)
def get_notifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1),
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_notif_service.get_student_notifications(
        db, current_user.manguoidung, skip, limit
    )
