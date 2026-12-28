"""Router Khảo sát học phần — Dành cho Sinh viên (db_khaosathocphan)."""

from fastapi import APIRouter, BackgroundTasks, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import SessionLocal, get_db
from app.dependencies.auth import require_sinhvien
from app.models.v2 import NguoiDung, PhanHoi
from app.nlp.pipeline import analyze_single_phanhoi
from app.schemas.student_survey import (
    StudentSurveyDetailResponse,
    StudentSurveyListItem,
    StudentSurveySubmitRequest,
    SurveySubmitSuccessResponse,
)
from app.services import student_survey_service

router = APIRouter(prefix="/student/surveys", tags=["Sinh viên - Làm khảo sát"])


@router.get(
    "/",
    response_model=list[StudentSurveyListItem],
    summary="Danh sách các học phần cần khảo sát",
)
def list_my_surveys(
    trangthai: str | None = Query(
        None,
        description="Lọc theo trạng thái: 'chua_lam', 'dang_lam', 'da_hoan_thanh', 'da_het_han'",
    ),
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_survey_service.get_student_surveys(
        db, current_user.manguoidung, trangthai
    )


@router.get(
    "/terms",
    summary="Danh sách tất cả học kỳ",
)
def list_student_terms(
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_survey_service.get_student_terms(db)


@router.get(
    "/{madotks}/{mahocphan}",
    response_model=StudentSurveyDetailResponse,
    summary="Chi tiết câu hỏi khảo sát của một học phần trong đợt khảo sát",
)
def get_survey_detail(
    madotks: int,
    mahocphan: str,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_survey_service.get_survey_detail(
        db, madotks, mahocphan, current_user.manguoidung
    )


@router.post(
    "/{madotks}/{mahocphan}/save-draft",
    response_model=SurveySubmitSuccessResponse,
    summary="Lưu nháp câu trả lời khảo sát",
)
def save_draft(
    madotks: int,
    mahocphan: str,
    body: StudentSurveySubmitRequest,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    return student_survey_service.save_or_submit_survey(
        db, madotks, mahocphan, current_user.manguoidung, body, is_submit=False
    )


def _run_nlp_background(masv: str, mahocphan: str, madotks: int) -> None:
    """Chạy NLP PhoBERT + mDeBERTa-v3 tự động ở nền ngay sau khi sinh viên nộp bài."""
    bg_db = SessionLocal()
    try:
        ph = (
            bg_db.query(PhanHoi)
            .filter(
                PhanHoi.masv == masv,
                PhanHoi.mahocphan == mahocphan,
                PhanHoi.madotks == madotks,
            )
            .first()
        )
        if ph:
            analyze_single_phanhoi(bg_db, ph.maphanhoi)
    finally:
        bg_db.close()


@router.post(
    "/{madotks}/{mahocphan}/submit",
    response_model=SurveySubmitSuccessResponse,
    status_code=status.HTTP_200_OK,
    summary="Nộp bài khảo sát chính thức (khóa phiếu)",
)
def submit_survey(
    madotks: int,
    mahocphan: str,
    body: StudentSurveySubmitRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_sinhvien),
):
    res = student_survey_service.save_or_submit_survey(
        db, madotks, mahocphan, current_user.manguoidung, body, is_submit=True
    )
    background_tasks.add_task(
        _run_nlp_background,
        current_user.manguoidung,
        mahocphan,
        madotks,
    )
    return res
