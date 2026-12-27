"""Router Quản lý Bộ câu hỏi & Câu hỏi khảo sát — Admin v2."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import BoCauHoi, CauHoi, NguoiDung
from app.schemas.admin_v2 import (
    BoCauHoiCreate,
    BoCauHoiOut,
    BoCauHoiUpdate,
    CauHoiCreate,
    CauHoiOut,
    CauHoiUpdate,
)

router = APIRouter(prefix="/admin", tags=["Admin - Bộ câu hỏi & Câu hỏi"])


@router.get("/bocauhoi", response_model=list[BoCauHoiOut])
def list_bocauhoi(
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    rows = db.query(BoCauHoi).order_by(BoCauHoi.maboch.desc()).all()
    counts = dict(db.query(CauHoi.maboch, func.count(CauHoi.macauhoi)).group_by(CauHoi.maboch).all())
    return [
        BoCauHoiOut(
            maboch=b.maboch,
            tenboch=b.tenboch,
            mota=b.mota,
            ngaytao=b.ngaytao,
            socauhoi=int(counts.get(b.maboch, 0)),
        )
        for b in rows
    ]


@router.post("/bocauhoi", response_model=BoCauHoiOut, status_code=status.HTTP_201_CREATED)
def create_bocauhoi(
    body: BoCauHoiCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    b = BoCauHoi(tenboch=body.tenboch.strip(), mota=body.mota)
    db.add(b)
    db.commit()
    db.refresh(b)
    return BoCauHoiOut(maboch=b.maboch, tenboch=b.tenboch, mota=b.mota, ngaytao=b.ngaytao, socauhoi=0)


@router.put("/bocauhoi/{maboch}", response_model=BoCauHoiOut)
def update_bocauhoi(
    maboch: int,
    body: BoCauHoiUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    b = db.get(BoCauHoi, maboch)
    if not b:
        raise HTTPException(status_code=404, detail="Không tìm thấy bộ câu hỏi.")
    if body.tenboch is not None:
        b.tenboch = body.tenboch.strip()
    if body.mota is not None:
        b.mota = body.mota
    db.commit()
    db.refresh(b)
    cnt = int(db.query(func.count(CauHoi.macauhoi)).filter(CauHoi.maboch == maboch).scalar() or 0)
    return BoCauHoiOut(maboch=b.maboch, tenboch=b.tenboch, mota=b.mota, ngaytao=b.ngaytao, socauhoi=cnt)


@router.delete("/bocauhoi/{maboch}")
def delete_bocauhoi(
    maboch: int,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    b = db.get(BoCauHoi, maboch)
    if not b:
        raise HTTPException(status_code=404, detail="Không tìm thấy bộ câu hỏi.")
    try:
        db.delete(b)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa bộ câu hỏi vì đang được đợt khảo sát sử dụng hoặc đã có câu trả lời.",
        )
    return {"message": f"Đã xóa bộ câu hỏi #{maboch}."}


# --- CÂU HỎI TRONG BỘ ---
@router.get("/bocauhoi/{maboch}/cauhoi", response_model=list[CauHoiOut])
def list_cauhoi(
    maboch: int,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    if not db.get(BoCauHoi, maboch):
        raise HTTPException(status_code=404, detail="Không tìm thấy bộ câu hỏi.")
    rows = (
        db.query(CauHoi)
        .filter(CauHoi.maboch == maboch)
        .order_by(CauHoi.thutuch.asc(), CauHoi.macauhoi.asc())
        .all()
    )
    return [CauHoiOut.model_validate(q) for q in rows]


@router.post("/bocauhoi/{maboch}/cauhoi", response_model=CauHoiOut, status_code=status.HTTP_201_CREATED)
def create_cauhoi(
    maboch: int,
    body: CauHoiCreate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    if not db.get(BoCauHoi, maboch):
        raise HTTPException(status_code=404, detail="Không tìm thấy bộ câu hỏi.")
    q = CauHoi(
        maboch=maboch,
        phan=body.phan.strip(),
        nhomch=body.nhomch.strip() if body.nhomch else None,
        kyhieuch=body.kyhieuch.strip(),
        noidungch=body.noidungch.strip(),
        loaich=body.loaich,
        batbuoc=body.batbuoc,
        thutuch=body.thutuch,
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return CauHoiOut.model_validate(q)


@router.put("/cauhoi/{macauhoi}", response_model=CauHoiOut)
def update_cauhoi(
    macauhoi: int,
    body: CauHoiUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    q = db.get(CauHoi, macauhoi)
    if not q:
        raise HTTPException(status_code=404, detail="Không tìm thấy câu hỏi.")
    if body.phan is not None:
        q.phan = body.phan.strip()
    if body.nhomch is not None:
        q.nhomch = body.nhomch.strip() or None
    if body.kyhieuch is not None:
        q.kyhieuch = body.kyhieuch.strip()
    if body.noidungch is not None:
        q.noidungch = body.noidungch.strip()
    if body.loaich is not None:
        q.loaich = body.loaich
    if body.batbuoc is not None:
        q.batbuoc = body.batbuoc
    if body.thutuch is not None:
        q.thutuch = body.thutuch
    db.commit()
    db.refresh(q)
    return CauHoiOut.model_validate(q)


@router.delete("/cauhoi/{macauhoi}")
def delete_cauhoi(
    macauhoi: int,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    q = db.get(CauHoi, macauhoi)
    if not q:
        raise HTTPException(status_code=404, detail="Không tìm thấy câu hỏi.")
    try:
        db.delete(q)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Không thể xóa câu hỏi vì đã có sinh viên trả lời câu hỏi này.",
        )
    return {"message": f"Đã xóa câu hỏi #{macauhoi}."}
