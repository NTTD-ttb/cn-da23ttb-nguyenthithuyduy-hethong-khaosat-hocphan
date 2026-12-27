"""Router Kết quả khảo sát & Gợi ý cải thiện Gemini AI — Dành cho Giảng viên."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_giangvien
from app.models.v2 import NguoiDung
from app.schemas.lecturer import (
    AiRecommendationRequest,
    AiRecommendationResponse,
    AnonymousFeedbackListResponse,
    LecturerResultsOverviewResponse,
)
from app.services import gemini_recommendation_service, lecturer_service

router = APIRouter(prefix="/lecturer/results", tags=["Giảng viên - Kết quả khảo sát & AI"])


@router.get(
    "/overview",
    response_model=LecturerResultsOverviewResponse,
    summary="Tổng quan KPI, điểm định lượng Phần A-B, phân bố Phần C và thống kê NLP Phần D",
)
def get_results_overview(
    mahocky: str | None = Query(None),
    mahocphan: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.get_lecturer_results_overview(
        db, current_user.manguoidung, mahocky, mahocphan
    )


@router.get(
    "/feedbacks",
    response_model=AnonymousFeedbackListResponse,
    summary="Danh sách phản hồi văn bản ẩn danh (câu 4.1, 4.2)",
)
def list_anonymous_feedbacks(
    mahocky: str | None = Query(None),
    mahocphan: str | None = Query(None),
    camxuc: str | None = Query(None),
    chude: str | None = Query(None),
    search: str | None = Query(None, max_length=200),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return lecturer_service.get_lecturer_anonymous_feedbacks(
        db=db,
        magiangvien=current_user.manguoidung,
        mahocky=mahocky,
        mahocphan=mahocphan,
        camxuc=camxuc,
        chude=chude,
        search=search,
        skip=skip,
        limit=limit,
    )


@router.post(
    "/ai-recommendations",
    response_model=AiRecommendationResponse,
    summary="Tạo gợi ý cải thiện bằng Gemini AI từ kết quả khảo sát ẩn danh",
)
def generate_ai_recommendations(
    body: AiRecommendationRequest,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_giangvien),
):
    return gemini_recommendation_service.generate_lecturer_recommendations(
        db=db,
        magiangvien=current_user.manguoidung,
        mahocky=body.mahocky,
        mahocphan=body.mahocphan,
    )
