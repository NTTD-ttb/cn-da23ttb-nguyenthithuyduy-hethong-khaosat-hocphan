"""Nghiệp vụ Làm khảo sát của Sinh viên (CSDL mới db_khaosathocphan)."""

from datetime import datetime
from fastapi import HTTPException, status
from sqlalchemy import and_
from sqlalchemy.orm import Session, aliased

from app.models.v2 import (
    CauHoi,
    CauTraLoi,
    DangKyHocPhan,
    DotKhaoSat,
    HocKy,
    HocPhan,
    Khoa,
    NguoiDung,
    PhanHoi,
)
from app.schemas.student_survey import (
    CurrentAnswer,
    QuestionForStudent,
    StudentSurveyDetailResponse,
    StudentSurveyListItem,
    StudentSurveySubmitRequest,
    SurveySubmitSuccessResponse,
)


def _compute_survey_status(dot: DotKhaoSat, phanhoi: PhanHoi | None, now: datetime) -> str:
    if phanhoi and phanhoi.trangthaiphieu == "da_gui":
        return "da_hoan_thanh"
    if dot.trangthai == "dadong" or (dot.tgketthuc and now > dot.tgketthuc):
        return "da_het_han"
    if phanhoi and phanhoi.trangthaiphieu == "nhap":
        return "dang_lam"
    return "chua_lam"


def get_student_terms(db: Session) -> list[dict]:
    """Lấy danh sách học kỳ sắp xếp mới nhất trước."""
    terms = db.query(HocKy).order_by(HocKy.ngaybatdau.desc()).all()
    return [
        {
            "mahocky": t.mahocky,
            "tenhocky": t.tenhocky,
            "namhoc": t.namhoc,
            "loaihk": t.loaihk,
            "ngaybatdau": t.ngaybatdau.isoformat() if t.ngaybatdau else None,
            "ngayketthuc": t.ngayketthuc.isoformat() if t.ngayketthuc else None,
        }
        for t in terms
    ]


def get_student_surveys(
    db: Session,
    masv: str,
    trangthai_filter: str | None = None,
) -> list[StudentSurveyListItem]:
    """Lấy danh sách khảo sát học phần sinh viên cần thực hiện hoặc đã hoàn thành."""
    GiangVien = aliased(NguoiDung)
    now = datetime.now()

    rows = (
        db.query(DotKhaoSat, HocPhan, Khoa, HocKy, GiangVien, PhanHoi)
        .select_from(DangKyHocPhan)
        .join(HocPhan, DangKyHocPhan.mahocphan == HocPhan.mahocphan)
        .join(Khoa, HocPhan.makhoa == Khoa.makhoa)
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
        .join(GiangVien, HocPhan.magiangvien == GiangVien.manguoidung)
        .join(
            DotKhaoSat,
            and_(
                DotKhaoSat.mahocky == HocPhan.mahocky,
                DotKhaoSat.trangthai.in_(["dangmo", "dadong"]),
            ),
        )
        .outerjoin(
            PhanHoi,
            and_(
                PhanHoi.masv == masv,
                PhanHoi.mahocphan == HocPhan.mahocphan,
                PhanHoi.madotks == DotKhaoSat.madotks,
            ),
        )
        .filter(DangKyHocPhan.masv == masv)
        .order_by(DotKhaoSat.tgketthuc.desc(), HocPhan.tenhocphan.asc())
        .all()
    )

    items: list[StudentSurveyListItem] = []
    for dot, hp, khoa, hk, gv, ph in rows:
        st = _compute_survey_status(dot, ph, now)
        if trangthai_filter and st != trangthai_filter:
            continue
        items.append(
            StudentSurveyListItem(
                madotks=dot.madotks,
                tendotks=dot.tendotks,
                mahocphan=hp.mahocphan,
                tenhocphan=hp.tenhocphan,
                mota=hp.mota,
                tenkhoa=khoa.tenkhoa,
                tengiangvien=gv.tennguoidung,
                mahocky=hk.mahocky,
                tenhocky=hk.tenhocky,
                namhoc=hk.namhoc,
                trangthai=st,
                tgbatdau=dot.tgbatdau,
                tgketthuc=dot.tgketthuc,
                thoigiangui=ph.thoigiangui if ph else None,
            )
        )
    return items


def _verify_student_survey_access(
    db: Session,
    madotks: int,
    mahocphan: str,
    masv: str,
) -> tuple[DotKhaoSat, HocPhan, Khoa, HocKy, NguoiDung, PhanHoi | None]:
    GiangVien = aliased(NguoiDung)
    row = (
        db.query(DotKhaoSat, HocPhan, Khoa, HocKy, GiangVien, PhanHoi)
        .select_from(DangKyHocPhan)
        .join(HocPhan, DangKyHocPhan.mahocphan == HocPhan.mahocphan)
        .join(Khoa, HocPhan.makhoa == Khoa.makhoa)
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
        .join(GiangVien, HocPhan.magiangvien == GiangVien.manguoidung)
        .join(DotKhaoSat, DotKhaoSat.mahocky == HocPhan.mahocky)
        .outerjoin(
            PhanHoi,
            and_(
                PhanHoi.masv == masv,
                PhanHoi.mahocphan == HocPhan.mahocphan,
                PhanHoi.madotks == DotKhaoSat.madotks,
            ),
        )
        .filter(
            DangKyHocPhan.masv == masv,
            HocPhan.mahocphan == mahocphan,
            DotKhaoSat.madotks == madotks,
        )
        .first()
    )

    if not row:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bạn không có quyền truy cập bài khảo sát này hoặc khảo sát không tồn tại.",
        )

    dot, hp, khoa, hk, gv, ph = row
    if dot.trangthai not in ("dangmo", "dadong"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Đợt khảo sát này hiện chưa mở.",
        )

    return dot, hp, khoa, hk, gv, ph


def get_survey_detail(
    db: Session,
    madotks: int,
    mahocphan: str,
    masv: str,
) -> StudentSurveyDetailResponse:
    dot, hp, khoa, hk, gv, ph = _verify_student_survey_access(db, madotks, mahocphan, masv)
    now = datetime.now()
    st = _compute_survey_status(dot, ph, now)

    if dot.trangthai == "dadong" and st != "da_hoan_thanh":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Đợt khảo sát đã đóng, bạn không thể thực hiện bài khảo sát này.",
        )

    questions = (
        db.query(CauHoi)
        .filter(CauHoi.maboch == dot.maboch)
        .order_by(CauHoi.thutuch.asc(), CauHoi.macauhoi.asc())
        .all()
    )

    saved_answers: list[CurrentAnswer] = []
    if ph:
        ans_rows = db.query(CauTraLoi).filter(CauTraLoi.maphanhoi == ph.maphanhoi).all()
        saved_answers = [
            CurrentAnswer(
                macauhoi=a.macauhoi,
                diem=a.diem,
                noidungvanban=a.noidungvanban,
            )
            for a in ans_rows
        ]

    return StudentSurveyDetailResponse(
        madotks=dot.madotks,
        tendotks=dot.tendotks,
        mahocphan=hp.mahocphan,
        tenhocphan=hp.tenhocphan,
        tenkhoa=khoa.tenkhoa,
        tengiangvien=gv.tennguoidung,
        mahocky=hk.mahocky,
        tenhocky=hk.tenhocky,
        namhoc=hk.namhoc,
        trangthai=st,
        tgbatdau=dot.tgbatdau,
        tgketthuc=dot.tgketthuc,
        thoigiangui=ph.thoigiangui if ph else None,
        cauhoi=[QuestionForStudent.model_validate(q) for q in questions],
        cautraloi_daluu=saved_answers,
    )


def save_or_submit_survey(
    db: Session,
    madotks: int,
    mahocphan: str,
    masv: str,
    data: StudentSurveySubmitRequest,
    is_submit: bool = False,
) -> SurveySubmitSuccessResponse:
    dot, _, _, _, _, ph = _verify_student_survey_access(db, madotks, mahocphan, masv)
    now = datetime.now()

    if ph and ph.trangthaiphieu == "da_gui":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bạn đã nộp bài khảo sát này trước đó, không thể sửa đổi.",
        )

    if dot.trangthai != "dangmo" or (dot.tgketthuc and now > dot.tgketthuc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Đợt khảo sát này đã đóng hoặc hết thời hạn thực hiện.",
        )

    # Lấy danh sách câu hỏi thuộc bộ câu hỏi của đợt khảo sát
    all_questions = db.query(CauHoi).filter(CauHoi.maboch == dot.maboch).all()
    question_map = {q.macauhoi: q for q in all_questions}

    # Kiểm tra câu hỏi bắt buộc khi nộp bài chính thức
    if is_submit:
        answer_map = {item.macauhoi: item for item in data.cautraloi}
        for q in all_questions:
            if not q.batbuoc:
                continue
            ans = answer_map.get(q.macauhoi)
            if q.loaich in ("dongy", "thoiluong"):
                if not ans or ans.diem is None or not (1 <= ans.diem <= 5):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Câu hỏi bắt buộc '{q.kyhieuch}' chưa được chọn điểm đánh giá.",
                    )
            elif q.loaich == "tuluan":
                if not ans or not ans.noidungvanban or not ans.noidungvanban.strip():
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Câu hỏi bắt buộc '{q.kyhieuch}' chưa được nhập nội dung.",
                    )

    # Upsert bản ghi PhanHoi
    if not ph:
        ph = PhanHoi(
            masv=masv,
            mahocphan=mahocphan,
            madotks=madotks,
            trangthaiphieu="da_gui" if is_submit else "nhap",
            thoigiangui=now if is_submit else None,
            trangthaiphantich="chua_phan_tich",
        )
        db.add(ph)
        db.flush()
    else:
        if is_submit:
            ph.trangthaiphieu = "da_gui"
            ph.thoigiangui = now
            ph.trangthaiphantich = "chua_phan_tich"
        else:
            ph.trangthaiphieu = "nhap"

    # Upsert từng câu trả lời hợp lệ thuộc bộ câu hỏi
    for item in data.cautraloi:
        q = question_map.get(item.macauhoi)
        if not q:
            continue
        diem_val = item.diem if q.loaich in ("dongy", "thoiluong") else None
        text_val = item.noidungvanban.strip() if (q.loaich == "tuluan" and item.noidungvanban) else None
        if text_val == "":
            text_val = None

        existing = (
            db.query(CauTraLoi)
            .filter(
                CauTraLoi.maphanhoi == ph.maphanhoi,
                CauTraLoi.macauhoi == item.macauhoi,
            )
            .first()
        )
        if not existing:
            db.add(
                CauTraLoi(
                    maphanhoi=ph.maphanhoi,
                    macauhoi=item.macauhoi,
                    diem=diem_val,
                    noidungvanban=text_val,
                )
            )
        else:
            existing.diem = diem_val
            existing.noidungvanban = text_val

    db.commit()

    return SurveySubmitSuccessResponse(
        madotks=madotks,
        mahocphan=mahocphan,
        trangthai="da_hoan_thanh" if is_submit else "dang_lam",
        message="Nộp bài khảo sát thành công!" if is_submit else "Đã lưu bản nháp thành công!",
        thoigiangui=now if is_submit else None,
    )
