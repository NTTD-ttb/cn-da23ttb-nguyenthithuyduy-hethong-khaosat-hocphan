"""Router Dashboard Tổng quan — Admin v2."""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import (
    BoCauHoi,
    DangKyHocPhan,
    DanhMucCamXuc,
    DotKhaoSat,
    HocKy,
    HocPhan,
    KetQuaCamXuc,
    NguoiDung,
    PhanHoi,
    YeuCauHoTro,
)
from app.schemas.admin_v2 import AdminDashboardOut, DotKhaoSatOut
from app.schemas.lecturer import SentimentStat
from app.services.lecturer_service import SENTIMENT_ORDER

router = APIRouter(prefix="/admin", tags=["Admin - Tổng quan"])


@router.get("/dashboard", response_model=AdminDashboardOut)
def get_dashboard(
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    tong_sinhvien = int(db.query(func.count(NguoiDung.manguoidung)).filter(NguoiDung.quyen == "sinhvien").scalar() or 0)
    tong_giangvien = int(db.query(func.count(NguoiDung.manguoidung)).filter(NguoiDung.quyen == "giangvien").scalar() or 0)
    tong_hocphan = int(db.query(func.count(HocPhan.mahocphan)).scalar() or 0)
    tong_dotkhaosat = int(db.query(func.count(DotKhaoSat.madotks)).scalar() or 0)
    dot_dangmo = int(db.query(func.count(DotKhaoSat.madotks)).filter(DotKhaoSat.trangthai == "dangmo").scalar() or 0)
    tong_dangky = int(db.query(func.count(DangKyHocPhan.masv)).scalar() or 0)
    tong_phieu_danop = int(db.query(func.count(PhanHoi.maphanhoi)).filter(PhanHoi.trangthaiphieu == "da_gui").scalar() or 0)
    tyle_thamgia = round(tong_phieu_danop / tong_dangky * 100, 1) if tong_dangky > 0 else 0.0
    tong_phanhoi_chua_nlp = int(
        db.query(func.count(PhanHoi.maphanhoi))
        .filter(PhanHoi.trangthaiphieu == "da_gui", PhanHoi.trangthaiphantich != "da_phan_tich")
        .scalar()
        or 0
    )
    yeucau_choxuly = int(
        db.query(func.count(YeuCauHoTro.mayc))
        .filter(YeuCauHoTro.trangthaixuly.in_(["cho_xu_ly", "dang_xu_ly"]))
        .scalar()
        or 0
    )

    all_sents = [r.tencamxuc for r in db.query(DanhMucCamXuc).all()]
    ordered_sents = [s for s in SENTIMENT_ORDER if s in all_sents] + [s for s in all_sents if s not in SENTIMENT_ORDER]
    sent_rows = dict(
        db.query(DanhMucCamXuc.tencamxuc, func.count(KetQuaCamXuc.makq))
        .join(KetQuaCamXuc, DanhMucCamXuc.macamxuc == KetQuaCamXuc.macamxuc)
        .group_by(DanhMucCamXuc.tencamxuc)
        .all()
    )
    total_nlp = sum(sent_rows.values())
    phanbo_camxuc = [
        SentimentStat(
            tencamxuc=s,
            soluong=int(sent_rows.get(s, 0)),
            tyle=round(int(sent_rows.get(s, 0)) / total_nlp * 100, 1) if total_nlp > 0 else 0.0,
        )
        for s in ordered_sents
    ]

    recent_rows = (
        db.query(DotKhaoSat, HocKy.tenhocky, HocKy.namhoc, BoCauHoi.tenboch)
        .join(HocKy, DotKhaoSat.mahocky == HocKy.mahocky)
        .join(BoCauHoi, DotKhaoSat.maboch == BoCauHoi.maboch)
        .order_by(DotKhaoSat.thoidiemtao.desc())
        .limit(5)
        .all()
    )
    dot_gan_nhat = []
    for dot, tenhk, namhoc, tenboch in recent_rows:
        so_hp = int(
            db.query(func.count(func.distinct(DangKyHocPhan.mahocphan)))
            .join(HocPhan, DangKyHocPhan.mahocphan == HocPhan.mahocphan)
            .filter(HocPhan.mahocky == dot.mahocky)
            .scalar()
            or 0
        )
        so_phieu = int(
            db.query(func.count(PhanHoi.maphanhoi))
            .filter(PhanHoi.madotks == dot.madotks, PhanHoi.trangthaiphieu == "da_gui")
            .scalar()
            or 0
        )
        dot_gan_nhat.append(
            DotKhaoSatOut(
                madotks=dot.madotks,
                tendotks=dot.tendotks,
                mota=dot.mota,
                tgbatdau=dot.tgbatdau,
                tgketthuc=dot.tgketthuc,
                trangthai=dot.trangthai,
                thoidiemtao=dot.thoidiemtao,
                mahocky=dot.mahocky,
                tenhocky=tenhk,
                namhoc=namhoc,
                maboch=dot.maboch,
                tenboch=tenboch,
                sohocphan_apdung=so_hp,
                sophieu_danop=so_phieu,
            )
        )

    return AdminDashboardOut(
        tong_sinhvien=tong_sinhvien,
        tong_giangvien=tong_giangvien,
        tong_hocphan=tong_hocphan,
        tong_dotkhaosat=tong_dotkhaosat,
        dot_dangmo=dot_dangmo,
        tong_phieu_danop=tong_phieu_danop,
        tong_dangky=tong_dangky,
        tyle_thamgia=tyle_thamgia,
        tong_phanhoi_chua_nlp=tong_phanhoi_chua_nlp,
        yeucau_choxuly=yeucau_choxuly,
        phanbo_camxuc=phanbo_camxuc,
        dot_gan_nhat=dot_gan_nhat,
    )
