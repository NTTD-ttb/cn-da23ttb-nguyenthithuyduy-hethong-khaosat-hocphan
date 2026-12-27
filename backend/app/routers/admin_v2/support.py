"""Router Thông báo & Yêu cầu hỗ trợ từ Sinh viên — Admin v2."""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, aliased

from app.core.database import get_db
from app.dependencies.auth import require_quantrivien
from app.models.v2 import Khoa, NguoiDung, ThongBao, YeuCauHoTro
from app.schemas.admin_v2 import (
    ThongBaoCreate,
    ThongBaoOut,
    ThongBaoStatusUpdate,
    ThongBaoUpdate,
    YeuCauAdminOut,
    YeuCauReplyUpdate,
)

router = APIRouter(prefix="/admin", tags=["Admin - Thông báo & Hỗ trợ"])


# --- THÔNG BÁO ---
@router.get("/thongbao", response_model=list[ThongBaoOut])
def list_thongbao(
    doituongnhan: str | None = Query(None),
    trangthai: str | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    Tao = aliased(NguoiDung)
    Nhan = aliased(NguoiDung)
    q = (
        db.query(ThongBao, Tao.tennguoidung.label("ten_tao"), Nhan.tennguoidung.label("ten_nhan"))
        .outerjoin(Tao, ThongBao.nguoitao == Tao.manguoidung)
        .outerjoin(Nhan, ThongBao.manguoinhan == Nhan.manguoidung)
    )
    if doituongnhan:
        q = q.filter(ThongBao.doituongnhan == doituongnhan)
    if trangthai:
        q = q.filter(ThongBao.trangthai == trangthai)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter(or_(ThongBao.tieudetb.ilike(p), ThongBao.noidungtb.ilike(p)))
    rows = q.order_by(ThongBao.thoidiemtb.desc()).all()
    return [
        ThongBaoOut(
            matb=tb.matb,
            tieudetb=tb.tieudetb,
            noidungtb=tb.noidungtb,
            thoidiemtb=tb.thoidiemtb,
            doituongnhan=tb.doituongnhan,
            trangthai=tb.trangthai,
            nguoitao=tb.nguoitao,
            ten_nguoitao=ten_tao,
            manguoinhan=tb.manguoinhan,
            ten_nguoinhan=ten_nhan,
        )
        for tb, ten_tao, ten_nhan in rows
    ]


@router.post("/thongbao", response_model=ThongBaoOut, status_code=status.HTTP_201_CREATED)
def create_thongbao(
    body: ThongBaoCreate,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_quantrivien),
):
    manguoinhan = body.manguoinhan.strip() if body.manguoinhan else None
    ten_nhan = None
    if body.doituongnhan == "canhan":
        if not manguoinhan:
            raise HTTPException(status_code=400, detail="Vui lòng chọn người nhận cụ thể cho thông báo cá nhân.")
        u_nhan = db.get(NguoiDung, manguoinhan)
        if not u_nhan:
            raise HTTPException(status_code=400, detail="Người nhận không tồn tại.")
        ten_nhan = u_nhan.tennguoidung
    else:
        manguoinhan = None

    tb = ThongBao(
        tieudetb=body.tieudetb.strip(),
        noidungtb=body.noidungtb.strip(),
        doituongnhan=body.doituongnhan,
        trangthai=body.trangthai,
        nguoitao=current_user.manguoidung,
        manguoinhan=manguoinhan,
    )
    db.add(tb)
    db.commit()
    db.refresh(tb)
    return ThongBaoOut(
        matb=tb.matb,
        tieudetb=tb.tieudetb,
        noidungtb=tb.noidungtb,
        thoidiemtb=tb.thoidiemtb,
        doituongnhan=tb.doituongnhan,
        trangthai=tb.trangthai,
        nguoitao=tb.nguoitao,
        ten_nguoitao=current_user.tennguoidung,
        manguoinhan=tb.manguoinhan,
        ten_nguoinhan=ten_nhan,
    )


@router.put("/thongbao/{matb}", response_model=ThongBaoOut)
def update_thongbao(
    matb: int,
    body: ThongBaoUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    tb = db.get(ThongBao, matb)
    if not tb:
        raise HTTPException(status_code=404, detail="Không tìm thấy thông báo.")
    if body.tieudetb is not None:
        tb.tieudetb = body.tieudetb.strip()
    if body.noidungtb is not None:
        tb.noidungtb = body.noidungtb.strip()
    if body.trangthai is not None:
        tb.trangthai = body.trangthai
    if body.doituongnhan is not None:
        tb.doituongnhan = body.doituongnhan
    if tb.doituongnhan == "canhan":
        target_id = body.manguoinhan if body.manguoinhan is not None else tb.manguoinhan
        if not target_id or not db.get(NguoiDung, target_id):
            raise HTTPException(status_code=400, detail="Người nhận cá nhân không hợp lệ.")
        tb.manguoinhan = target_id
    else:
        tb.manguoinhan = None
    db.commit()
    db.refresh(tb)
    u_tao = db.get(NguoiDung, tb.nguoitao)
    u_nhan = db.get(NguoiDung, tb.manguoinhan) if tb.manguoinhan else None
    return ThongBaoOut(
        matb=tb.matb,
        tieudetb=tb.tieudetb,
        noidungtb=tb.noidungtb,
        thoidiemtb=tb.thoidiemtb,
        doituongnhan=tb.doituongnhan,
        trangthai=tb.trangthai,
        nguoitao=tb.nguoitao,
        ten_nguoitao=u_tao.tennguoidung if u_tao else None,
        manguoinhan=tb.manguoinhan,
        ten_nguoinhan=u_nhan.tennguoidung if u_nhan else None,
    )


@router.patch("/thongbao/{matb}/status", response_model=ThongBaoOut)
def update_thongbao_status(
    matb: int,
    body: ThongBaoStatusUpdate,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    tb = db.get(ThongBao, matb)
    if not tb:
        raise HTTPException(status_code=404, detail="Không tìm thấy thông báo.")
    tb.trangthai = body.trangthai
    db.commit()
    db.refresh(tb)
    u_tao = db.get(NguoiDung, tb.nguoitao)
    u_nhan = db.get(NguoiDung, tb.manguoinhan) if tb.manguoinhan else None
    return ThongBaoOut(
        matb=tb.matb,
        tieudetb=tb.tieudetb,
        noidungtb=tb.noidungtb,
        thoidiemtb=tb.thoidiemtb,
        doituongnhan=tb.doituongnhan,
        trangthai=tb.trangthai,
        nguoitao=tb.nguoitao,
        ten_nguoitao=u_tao.tennguoidung if u_tao else None,
        manguoinhan=tb.manguoinhan,
        ten_nguoinhan=u_nhan.tennguoidung if u_nhan else None,
    )


@router.delete("/thongbao/{matb}")
def delete_thongbao(
    matb: int,
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    tb = db.get(ThongBao, matb)
    if not tb:
        raise HTTPException(status_code=404, detail="Không tìm thấy thông báo.")
    db.delete(tb)
    db.commit()
    return {"message": f"Đã xóa thông báo #{matb}."}


# --- YÊU CẦU HỖ TRỢ TỪ SINH VIÊN ---
@router.get("/yeucauhotro", response_model=list[YeuCauAdminOut])
def list_yeucauhotro(
    trangthaixuly: str | None = Query(None),
    loaiyc: str | None = Query(None),
    search: str | None = Query(None),
    db: Session = Depends(get_db),
    _: NguoiDung = Depends(require_quantrivien),
):
    SV = aliased(NguoiDung)
    AD = aliased(NguoiDung)
    q = (
        db.query(
            YeuCauHoTro,
            SV.tennguoidung.label("tensv"),
            SV.email.label("email_sv"),
            SV.sdt.label("sdt_sv"),
            SV.malop.label("malop_sv"),
            Khoa.tenkhoa.label("tenkhoa_sv"),
            AD.tennguoidung.label("ten_admin"),
        )
        .join(SV, YeuCauHoTro.masv == SV.manguoidung)
        .outerjoin(Khoa, SV.makhoa == Khoa.makhoa)
        .outerjoin(AD, YeuCauHoTro.maadmin == AD.manguoidung)
    )
    if trangthaixuly:
        q = q.filter(YeuCauHoTro.trangthaixuly == trangthaixuly)
    if loaiyc:
        q = q.filter(YeuCauHoTro.loaiyc == loaiyc)
    if search and search.strip():
        p = f"%{search.strip()}%"
        q = q.filter(
            or_(
                YeuCauHoTro.tieudeyc.ilike(p),
                YeuCauHoTro.noidungyc.ilike(p),
                YeuCauHoTro.masv.ilike(p),
                SV.tennguoidung.ilike(p),
            )
        )
    rows = q.order_by(YeuCauHoTro.thoidiemyc.desc()).all()
    return [
        YeuCauAdminOut(
            mayc=yc.mayc,
            loaiyc=yc.loaiyc,
            tieudeyc=yc.tieudeyc,
            noidungyc=yc.noidungyc,
            thoidiemyc=yc.thoidiemyc,
            trangthaixuly=yc.trangthaixuly,
            thoidiemxuly=yc.thoidiemxuly,
            noidungphanhoi=yc.noidungphanhoi,
            masv=yc.masv,
            tensv=tensv,
            email_sv=email_sv,
            sdt_sv=sdt_sv,
            malop_sv=malop_sv,
            tenkhoa_sv=tenkhoa_sv,
            maadmin=yc.maadmin,
            ten_admin=ten_admin,
        )
        for yc, tensv, email_sv, sdt_sv, malop_sv, tenkhoa_sv, ten_admin in rows
    ]


@router.put("/yeucauhotro/{mayc}", response_model=YeuCauAdminOut)
def reply_yeucauhotro(
    mayc: int,
    body: YeuCauReplyUpdate,
    db: Session = Depends(get_db),
    current_user: NguoiDung = Depends(require_quantrivien),
):
    yc = db.get(YeuCauHoTro, mayc)
    if not yc:
        raise HTTPException(status_code=404, detail="Không tìm thấy yêu cầu hỗ trợ.")
    yc.trangthaixuly = body.trangthaixuly
    if body.noidungphanhoi is not None:
        yc.noidungphanhoi = body.noidungphanhoi.strip() or None
    yc.maadmin = current_user.manguoidung
    if body.trangthaixuly == "cho_xu_ly":
        yc.thoidiemxuly = None
    else:
        yc.thoidiemxuly = datetime.now()
    db.commit()
    db.refresh(yc)
    sv = db.get(NguoiDung, yc.masv)
    khoa_sv = db.get(Khoa, sv.makhoa) if sv and sv.makhoa else None
    return YeuCauAdminOut(
        mayc=yc.mayc,
        loaiyc=yc.loaiyc,
        tieudeyc=yc.tieudeyc,
        noidungyc=yc.noidungyc,
        thoidiemyc=yc.thoidiemyc,
        trangthaixuly=yc.trangthaixuly,
        thoidiemxuly=yc.thoidiemxuly,
        noidungphanhoi=yc.noidungphanhoi,
        masv=yc.masv,
        tensv=sv.tennguoidung if sv else None,
        email_sv=sv.email if sv else None,
        sdt_sv=sv.sdt if sv else None,
        malop_sv=sv.malop if sv else None,
        tenkhoa_sv=khoa_sv.tenkhoa if khoa_sv else None,
        maadmin=yc.maadmin,
        ten_admin=current_user.tennguoidung,
    )
