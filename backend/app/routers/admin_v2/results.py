"""Router Kết quả khảo sát, NLP Pipeline & Gemini AI — Admin v2."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import NguoiDung
from app.schemas.admin_v2 import AdminAiRecommendRequest, AdminResultsOverviewOut
from app.schemas.lecturer import AiRecommendationResponse, AnonymousFeedbackListResponse
from app.services import admin_v2_results_service

router = APIRouter(prefix="/admin/results", tags=["Admin - Kết quả & Phân tích AI"])


@router.get("/filters")
def get_filters(
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    return admin_v2_results_service.get_filter_options(db)


@router.get("/overview", response_model=AdminResultsOverviewOut)
def get_overview(
    madotks: int | None = Query(None),
    makhoa: str | None = Query(None),
    mahocky: str | None = Query(None),
    magiangvien: str | None = Query(None),
    mahocphan: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    return admin_v2_results_service.get_admin_results_overview(
        db, makhoa, mahocky, magiangvien, mahocphan, madotks
    )


@router.get("/feedbacks", response_model=AnonymousFeedbackListResponse)
def list_feedbacks(
    madotks: int | None = Query(None),
    makhoa: str | None = Query(None),
    mahocky: str | None = Query(None),
    magiangvien: str | None = Query(None),
    mahocphan: str | None = Query(None),
    camxuc: str | None = Query(None),
    chude: str | None = Query(None),
    search: str | None = Query(None, max_length=200),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    return admin_v2_results_service.get_admin_anonymous_feedbacks(
        db=db,
        makhoa=makhoa,
        mahocky=mahocky,
        magiangvien=magiangvien,
        mahocphan=mahocphan,
        camxuc=camxuc,
        chude=chude,
        search=search,
        skip=skip,
        limit=limit,
        madotks=madotks,
    )


@router.post("/run-nlp")
def run_nlp_pipeline(
    madotks: int | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    from app.nlp.pipeline import analyze_pending_phanhois

    return analyze_pending_phanhois(db, madotks)


@router.post("/ai-recommendations", response_model=AiRecommendationResponse)
def ai_recommendations(
    body: AdminAiRecommendRequest,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    return admin_v2_results_service.generate_admin_ai_recommendations(
        db=db,
        makhoa=body.makhoa,
        mahocky=body.mahocky,
        magiangvien=body.magiangvien,
        mahocphan=body.mahocphan,
        madotks=body.madotks,
    )
