"""Router Quản lý Đợt khảo sát — Admin v2."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import (
    BoCauHoi,
    CauHoi,
    DangKyHocPhan,
    DotKhaoSat,
    HocKy,
    HocPhan,
    Khoa,
    Lop,
    NguoiDung,
    PhanHoi,
)
from app.schemas.admin_v2 import (
    DotKhaoSatCoursePreview,
    DotKhaoSatCreate,
    DotKhaoSatOut,
    DotKhaoSatStatusUpdate,
    DotKhaoSatUpdate,
)
from app.services.lecturer_service import extract_class_code

router = APIRouter(prefix="/admin/dotkhaosat", tags=["Admin - Đợt khảo sát"])


@router.get("/courses-by-term/{mahocky}", response_model=list[DotKhaoSatCoursePreview])
def list_enrolled_courses_by_term(
    mahocky: str,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    """Hiển thị các học phần trong học kỳ đã có sinh viên đăng ký để đối soát khi tạo đợt khảo sát."""
    known_lops = {r.malop: r.tenlop for r in db.query(Lop).all()}
    rows = (
        db.query(
            HocPhan.mahocphan,
            HocPhan.tenhocphan,
            Khoa.tenkhoa,
            NguoiDung.tennguoidung,
            func.count(DangKyHocPhan.masv).label("siso"),
        )
        .join(DangKyHocPhan, HocPhan.mahocphan == DangKyHocPhan.mahocphan)
        .join(Khoa, HocPhan.makhoa == Khoa.makhoa)
        .join(NguoiDung, HocPhan.magiangvien == NguoiDung.manguoidung)
        .filter(HocPhan.mahocky == mahocky)
        .group_by(HocPhan.mahocphan, HocPhan.tenhocphan, Khoa.tenkhoa, NguoiDung.tennguoidung)
        .order_by(HocPhan.mahocphan)
        .all()
    )
    return [
        DotKhaoSatCoursePreview(
            mahocphan=r.mahocphan,
            tenhocphan=r.tenhocphan,
            lop=extract_class_code(r.mahocphan, known_lops)[0],
            tenkhoa=r.tenkhoa,
            tengiangvien=r.tennguoidung,
            siso=int(r.siso),
        )
        for r in rows
    ]


@router.get("", response_model=list[DotKhaoSatOut])
def list_dotkhaosat(
    mahocky: str | None = Query(None),
    trangthai: str | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    q = (
        db.query(DotKhaoSat, HocKy.tenhocky, HocKy.namhoc, BoCauHoi.tenboch)
        .join(HocKy, DotKhaoSat.mahocky == HocKy.mahocky)
        .join(BoCauHoi, DotKhaoSat.maboch == BoCauHoi.maboch)
    )
    if mahocky:
        q = q.filter(DotKhaoSat.mahocky == mahocky)
    if trangthai:
        q = q.filter(DotKhaoSat.trangthai == trangthai)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter(or_(DotKhaoSat.tendotks.ilike(p), DotKhaoSat.mota.ilike(p)))
    rows = q.order_by(DotKhaoSat.thoidiemtao.desc()).all()

    cauhoi_counts = dict(
        db.query(CauHoi.maboch, func.count(CauHoi.macauhoi)).group_by(CauHoi.maboch).all()
    )

    out = []
    for dot, tenhk, namhoc, tenboch in rows:
        so_hp = int(
            db.query(func.count(func.distinct(DangKyHocPhan.mahocphan)))
            .join(HocPhan, DangKyHocPhan.mahocphan == HocPhan.mahocphan)
            .filter(HocPhan.mahocky == dot.mahocky)
            .scalar()
            or 0
        )
        tong_dk = int(
            db.query(func.count(DangKyHocPhan.masv))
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
        so_nhap = int(
            db.query(func.count(PhanHoi.maphanhoi))
            .filter(PhanHoi.madotks == dot.madotks, PhanHoi.trangthaiphieu == "nhap")
            .scalar()
            or 0
        )
        tyle = round(so_phieu / tong_dk * 100, 1) if tong_dk > 0 else 0.0
        out.append(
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
                socauhoi=int(cauhoi_counts.get(dot.maboch, 0)),
                sohocphan_apdung=so_hp,
                tong_luot_dangky=tong_dk,
                sophieu_danop=so_phieu,
                sophieu_nhap=so_nhap,
                tyle_hoanthanh=tyle,
            )
        )
    return out


@router.post("", response_model=DotKhaoSatOut, status_code=status.HTTP_201_CREATED)
def create_dotkhaosat(
    body: DotKhaoSatCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    if body.tgketthuc <= body.tgbatdau:
        raise HTTPException(status_code=400, detail="Thời gian kết thúc phải sau thời gian bắt đầu.")
    hk = db.get(HocKy, body.mahocky)
    if not hk:
        raise HTTPException(status_code=400, detail="Học kỳ không tồn tại.")
    bo = db.get(BoCauHoi, body.maboch)
    if not bo:
        raise HTTPException(status_code=400, detail="Bộ câu hỏi không tồn tại.")

    dot = DotKhaoSat(
        tendotks=body.tendotks.strip(),
        mota=body.mota,
        tgbatdau=body.tgbatdau.replace(tzinfo=None),
        tgketthuc=body.tgketthuc.replace(tzinfo=None),
        trangthai=body.trangthai,
        mahocky=body.mahocky,
        maboch=body.maboch,
    )
    try:
        db.add(dot)
        db.commit()
        db.refresh(dot)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Tên đợt khảo sát bị trùng trong cùng học kỳ.")

    return DotKhaoSatOut(
        madotks=dot.madotks,
        tendotks=dot.tendotks,
        mota=dot.mota,
        tgbatdau=dot.tgbatdau,
        tgketthuc=dot.tgketthuc,
        trangthai=dot.trangthai,
        thoidiemtao=dot.thoidiemtao,
        mahocky=dot.mahocky,
        tenhocky=hk.tenhocky,
        namhoc=hk.namhoc,
        maboch=dot.maboch,
        tenboch=bo.tenboch,
    )


@router.put("/{madotks}", response_model=DotKhaoSatOut)
def update_dotkhaosat(
    madotks: int,
    body: DotKhaoSatUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    dot = db.get(DotKhaoSat, madotks)
    if not dot:
        raise HTTPException(status_code=404, detail="Không tìm thấy đợt khảo sát.")
    new_start = body.tgbatdau.replace(tzinfo=None) if body.tgbatdau else dot.tgbatdau
    new_end = body.tgketthuc.replace(tzinfo=None) if body.tgketthuc else dot.tgketthuc
    if new_end <= new_start:
        raise HTTPException(status_code=400, detail="Thời gian kết thúc phải sau thời gian bắt đầu.")

    if body.tendotks is not None:
        dot.tendotks = body.tendotks.strip()
    if body.mota is not None:
        dot.mota = body.mota
    if body.trangthai is not None:
        dot.trangthai = body.trangthai
    if body.mahocky is not None:
        if not db.get(HocKy, body.mahocky):
            raise HTTPException(status_code=400, detail="Học kỳ không tồn tại.")
        dot.mahocky = body.mahocky
    if body.maboch is not None:
        if not db.get(BoCauHoi, body.maboch):
            raise HTTPException(status_code=400, detail="Bộ câu hỏi không tồn tại.")
        dot.maboch = body.maboch
    dot.tgbatdau = new_start
    dot.tgketthuc = new_end
    try:
        db.commit()
        db.refresh(dot)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Tên đợt khảo sát bị trùng trong cùng học kỳ.")

    hk = db.get(HocKy, dot.mahocky)
    bo = db.get(BoCauHoi, dot.maboch)
    return DotKhaoSatOut(
        madotks=dot.madotks,
        tendotks=dot.tendotks,
        mota=dot.mota,
        tgbatdau=dot.tgbatdau,
        tgketthuc=dot.tgketthuc,
        trangthai=dot.trangthai,
        thoidiemtao=dot.thoidiemtao,
        mahocky=dot.mahocky,
        tenhocky=hk.tenhocky if hk else None,
        namhoc=hk.namhoc if hk else None,
        maboch=dot.maboch,
        tenboch=bo.tenboch if bo else None,
    )


@router.patch("/{madotks}/status")
def update_dotkhaosat_status(
    madotks: int,
    body: DotKhaoSatStatusUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    dot = db.get(DotKhaoSat, madotks)
    if not dot:
        raise HTTPException(status_code=404, detail="Không tìm thấy đợt khảo sát.")
    dot.trangthai = body.trangthai
    db.commit()
    return {"madotks": madotks, "trangthai": dot.trangthai}


@router.delete("/{madotks}")
def delete_dotkhaosat(
    madotks: int,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    dot = db.get(DotKhaoSat, madotks)
    if not dot:
        raise HTTPException(status_code=404, detail="Không tìm thấy đợt khảo sát.")
    try:
        db.delete(dot)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa đợt khảo sát vì đã có sinh viên gửi phiếu phản hồi.",
        )
    return {"message": f"Đã xóa đợt khảo sát #{madotks}."}
