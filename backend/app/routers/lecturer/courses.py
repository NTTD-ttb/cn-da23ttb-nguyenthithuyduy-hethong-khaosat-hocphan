"""Router Học kỳ & Học phần phụ trách (chỉ xem) — Dành cho Giảng viên."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_giangvien
from app.models.v2 import NguoiDung
from app.schemas.lecturer import LecturerCourseItem, LecturerTermItem
from app.services import lecturer_service

router = APIRouter(prefix="/lecturer", tags=["Giảng viên - Học phần phụ trách"])


@router.get("/terms", response_model=list[LecturerTermItem], summary="Danh sách học kỳ giảng dạy")
def list_terms(
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.get_lecturer_terms(db, current_user.manguoidung)


@router.get("/courses", response_model=list[LecturerCourseItem], summary="Danh sách học phần phụ trách")
def list_courses(
    mahocky: str | None = Query(None, description="Lọc theo mã học kỳ"),
    search: str | None = Query(None, description="Tìm theo mã hoặc tên học phần"),
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.get_lecturer_courses(
        db, current_user.manguoidung, mahocky, search
    )
