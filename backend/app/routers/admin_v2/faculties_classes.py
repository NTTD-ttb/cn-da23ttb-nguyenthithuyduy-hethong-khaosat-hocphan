"""Router Quản lý Khoa & Lớp — Admin v2."""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import Khoa, Lop, NguoiDung
from app.schemas.admin_v2 import KhoaCreate, KhoaOut, KhoaUpdate, LopCreate, LopOut, LopUpdate

router = APIRouter(prefix="/admin", tags=["Admin - Khoa & Lớp"])


# --- KHOA ---
@router.get("/khoa", response_model=list[KhoaOut])
def list_khoa(
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    q = db.query(Khoa)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter((Khoa.makhoa.ilike(p)) | (Khoa.tenkhoa.ilike(p)))
    rows = q.order_by(Khoa.makhoa).all()

    lop_counts = dict(db.query(Lop.makhoa, func.count(Lop.malop)).group_by(Lop.makhoa).all())
    gv_counts = dict(
        db.query(NguoiDung.makhoa, func.count(NguoiDung.manguoidung))
        .filter(NguoiDung.quyen == "giangvien")
        .group_by(NguoiDung.makhoa)
        .all()
    )
    sv_counts = dict(
        db.query(NguoiDung.makhoa, func.count(NguoiDung.manguoidung))
        .filter(NguoiDung.quyen == "sinhvien")
        .group_by(NguoiDung.makhoa)
        .all()
    )
    return [
        KhoaOut(
            makhoa=k.makhoa,
            tenkhoa=k.tenkhoa,
            trangthai=k.trangthai,
            ngaytao=k.ngaytao,
            solop=int(lop_counts.get(k.makhoa, 0)),
            sogiangvien=int(gv_counts.get(k.makhoa, 0)),
            sosinhvien=int(sv_counts.get(k.makhoa, 0)),
        )
        for k in rows
    ]


@router.post("/khoa", response_model=KhoaOut, status_code=status.HTTP_201_CREATED)
def create_khoa(
    body: KhoaCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    code = body.makhoa.strip()
    if db.get(Khoa, code):
        raise HTTPException(status_code=400, detail=f"Mã khoa '{code}' đã tồn tại.")
    k = Khoa(makhoa=code, tenkhoa=body.tenkhoa.strip(), trangthai=body.trangthai)
    db.add(k)
    db.commit()
    db.refresh(k)
    return KhoaOut(makhoa=k.makhoa, tenkhoa=k.tenkhoa, trangthai=k.trangthai, ngaytao=k.ngaytao)


@router.put("/khoa/{makhoa}", response_model=KhoaOut)
def update_khoa(
    makhoa: str,
    body: KhoaUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    k = db.get(Khoa, makhoa)
    if not k:
        raise HTTPException(status_code=404, detail="Không tìm thấy khoa.")
    if body.tenkhoa is not None:
        k.tenkhoa = body.tenkhoa.strip()
    if body.trangthai is not None:
        k.trangthai = body.trangthai
    db.commit()
    db.refresh(k)
    return KhoaOut(makhoa=k.makhoa, tenkhoa=k.tenkhoa, trangthai=k.trangthai, ngaytao=k.ngaytao)


@router.delete("/khoa/{makhoa}", status_code=status.HTTP_200_OK)
def delete_khoa(
    makhoa: str,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    k = db.get(Khoa, makhoa)
    if not k:
        raise HTTPException(status_code=404, detail="Không tìm thấy khoa.")
    try:
        db.delete(k)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa khoa vì đang có lớp, học phần hoặc người dùng liên kết.",
        )
    return {"message": f"Đã xóa khoa {makhoa}."}


# --- LỚP ---
@router.get("/lop", response_model=list[LopOut])
def list_lop(
    makhoa: str | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    q = db.query(Lop, Khoa.tenkhoa).join(Khoa, Lop.makhoa == Khoa.makhoa)
    if makhoa:
        q = q.filter(Lop.makhoa == makhoa)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter((Lop.malop.ilike(p)) | (Lop.tenlop.ilike(p)))
    rows = q.order_by(Lop.malop).all()

    sv_counts = dict(
        db.query(NguoiDung.malop, func.count(NguoiDung.manguoidung))
        .filter(NguoiDung.quyen == "sinhvien", NguoiDung.malop.isnot(None))
        .group_by(NguoiDung.malop)
        .all()
    )
    return [
        LopOut(
            malop=l.malop,
            tenlop=l.tenlop,
            trangthailop=l.trangthailop,
            makhoa=l.makhoa,
            tenkhoa=tenkhoa,
            sosinhvien=int(sv_counts.get(l.malop, 0)),
            ngaytao=l.ngaytao,
            ngaycapnhat=l.ngaycapnhat,
        )
        for l, tenkhoa in rows
    ]


@router.post("/lop", response_model=LopOut, status_code=status.HTTP_201_CREATED)
def create_lop(
    body: LopCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    code = body.malop.strip()
    if db.get(Lop, code):
        raise HTTPException(status_code=400, detail=f"Mã lớp '{code}' đã tồn tại.")
    khoa = db.get(Khoa, body.makhoa)
    if not khoa:
        raise HTTPException(status_code=400, detail=f"Khoa '{body.makhoa}' không tồn tại.")
    l = Lop(
        malop=code,
        tenlop=body.tenlop.strip(),
        makhoa=body.makhoa,
        trangthailop=body.trangthailop,
    )
    db.add(l)
    db.commit()
    db.refresh(l)
    return LopOut(
        malop=l.malop,
        tenlop=l.tenlop,
        trangthailop=l.trangthailop,
        makhoa=l.makhoa,
        tenkhoa=khoa.tenkhoa,
        sosinhvien=0,
        ngaytao=l.ngaytao,
        ngaycapnhat=l.ngaycapnhat,
    )


@router.put("/lop/{malop}", response_model=LopOut)
def update_lop(
    malop: str,
    body: LopUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    l = db.get(Lop, malop)
    if not l:
        raise HTTPException(status_code=404, detail="Không tìm thấy lớp.")
    if body.makhoa is not None:
        if not db.get(Khoa, body.makhoa):
            raise HTTPException(status_code=400, detail=f"Khoa '{body.makhoa}' không tồn tại.")
        l.makhoa = body.makhoa
    if body.tenlop is not None:
        l.tenlop = body.tenlop.strip()
    if body.trangthailop is not None:
        l.trangthailop = body.trangthailop
    l.ngaycapnhat = datetime.now()
    db.commit()
    db.refresh(l)
    khoa = db.get(Khoa, l.makhoa)
    return LopOut(
        malop=l.malop,
        tenlop=l.tenlop,
        trangthailop=l.trangthailop,
        makhoa=l.makhoa,
        tenkhoa=khoa.tenkhoa if khoa else None,
        sosinhvien=0,
        ngaytao=l.ngaytao,
        ngaycapnhat=l.ngaycapnhat,
    )


@router.delete("/lop/{malop}", status_code=status.HTTP_200_OK)
def delete_lop(
    malop: str,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    l = db.get(Lop, malop)
    if not l:
        raise HTTPException(status_code=404, detail="Không tìm thấy lớp.")
    try:
        db.delete(l)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Không thể xóa lớp do ràng buộc dữ liệu.")
    return {"message": f"Đã xóa lớp {malop}."}
