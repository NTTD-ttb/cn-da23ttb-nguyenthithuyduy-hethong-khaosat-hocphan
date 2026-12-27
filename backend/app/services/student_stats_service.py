"""Nghiệp vụ Thống kê Khảo sát của Sinh viên (CSDL mới db_khaosathocphan)."""

from pydantic import BaseModel
from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.models.v2 import DangKyHocPhan, DotKhaoSat, HocKy, HocPhan, PhanHoi


class TermSurveyStat(BaseModel):
    mahocky: str
    tenhocky: str
    namhoc: str
    tong_duocgiao: int
    dahoanthanh: int
    chuahoanthanh: int
    tyle_hoanthanh: float


class StudentStatsSummaryResponse(BaseModel):
    tong_hocphan: int
    tong_dahoanthanh: int
    tyle_chung: float
    theo_hocky: list[TermSurveyStat]


def get_student_survey_stats(db: Session, masv: str) -> StudentStatsSummaryResponse:
    """Thống kê tiến độ khảo sát của sinh viên theo từng học kỳ."""
    rows = (
        db.query(HocPhan.mahocphan, DotKhaoSat, HocKy, PhanHoi)
        .select_from(DangKyHocPhan)
        .join(HocPhan, DangKyHocPhan.mahocphan == HocPhan.mahocphan)
        .join(HocKy, HocPhan.mahocky == HocKy.mahocky)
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
        .order_by(HocKy.ngaybatdau.desc())
        .all()
    )

    terms_dict: dict[str, dict] = {}
    total_all = len(rows)
    completed_all = 0

    for _, _, hk, ph in rows:
        if hk.mahocky not in terms_dict:
            terms_dict[hk.mahocky] = {
                "tenhocky": hk.tenhocky,
                "namhoc": hk.namhoc,
                "total": 0,
                "completed": 0,
            }
        terms_dict[hk.mahocky]["total"] += 1
        if ph and ph.trangthaiphieu == "da_gui":
            terms_dict[hk.mahocky]["completed"] += 1
            completed_all += 1

    theo_hocky = [
        TermSurveyStat(
            mahocky=mahocky,
            tenhocky=val["tenhocky"],
            namhoc=val["namhoc"],
            tong_duocgiao=val["total"],
            dahoanthanh=val["completed"],
            chuahoanthanh=val["total"] - val["completed"],
            tyle_hoanthanh=round(val["completed"] / val["total"] * 100, 2) if val["total"] else 0.0,
        )
        for mahocky, val in terms_dict.items()
    ]

    tyle_chung = round(completed_all / total_all * 100, 2) if total_all else 0.0

    return StudentStatsSummaryResponse(
        tong_hocphan=total_all,
        tong_dahoanthanh=completed_all,
        tyle_chung=tyle_chung,
        theo_hocky=theo_hocky,
    )
