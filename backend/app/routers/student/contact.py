"""Router Yêu cầu hỗ trợ — Dành cho Sinh viên (db_khaosathocphan)."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_sinhvien
from app.models.v2 import NguoiDung
from app.schemas.student_contact import StudentContactCreate, StudentContactResponse
from app.services import student_contact_service

router = APIRouter(prefix="/student/contact", tags=["Sinh viên - Hỗ trợ & Phản ánh"])


@router.post(
    "/",
    response_model=StudentContactResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Gửi yêu cầu hỗ trợ / báo lỗi / góp ý",
)
def send_contact_request(
    body: StudentContactCreate,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_contact_service.create_contact_request(
        db, current_user.manguoidung, body
    )


@router.get(
    "/my-requests",
    response_model=list[StudentContactResponse],
    summary="Xem lại danh sách yêu cầu hỗ trợ đã gửi và phản hồi từ quản trị viên",
)
def get_my_requests(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1),
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_contact_service.get_my_contact_requests(
        db, current_user.manguoidung, skip, limit
    )
